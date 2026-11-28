// Supplier damage claim report (Damages & suppliers → Supplier claims).
//
// One claim, three forms of the same content:
//   • ClaimDoc   – the detailed report on screen and on paper (Print claim);
//   • claimPdf   – the same report as a PDF file (Download claim), built with the app's own PDF writer (lib/pdf);
//   • claimText  – a plain-text version for the body of an email or a WhatsApp message (Send claim to supplier).
// ClaimPreview shows the report in a full-screen preview with Print, Download and Send; SendClaim is the panel that
// sends it by email or WhatsApp (or, on phones, shares the PDF itself through the device's share sheet).
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { brName, type Claim, type Damage } from '../../data/catalogue';
import { COMPANY } from '../../data/hirePurchase';
import { ghPhone, type Sup } from '../../data/suppliers';
import { downloadBlob, renderPdf } from '../../lib/pdf';
import { cx, ghs } from '../../lib/format';
import CompanyLogo from '../../components/CompanyLogo';

const SRC: Record<Damage['src'], string> = { storage: 'Found in storage', customer: 'Customer return', transit: 'Damaged in transit' };
const STATUS: Record<Claim['status'], string> = { draft: 'Draft', sent: 'Sent to supplier', collected: 'Collected by supplier', closed: 'Closed' };

/** Everything the report needs about one claim. */
export type ClaimCtx = { c: Claim; sup?: Sup; recs: Damage[]; me: string };

/** What the claim asks for: repair or replace when any item has a manufacturing fault, else replace or credit. */
const remedy = (recs: Damage[]) => (recs.some((r) => r.cause === 'Manufacturing fault') ? 'Repair or replace the items' : 'Replace the items or issue a credit note');
const totalOf = (recs: Damage[]) => recs.reduce((s, r) => s + r.value, 0);
const unitsOf = (recs: Damage[]) => recs.reduce((s, r) => s + r.qty, 0);
const person = (sup?: Sup) => sup?.contact.split(' · ')[0]?.trim() || '';

/**
 * claimLetter: the wording of the claim letter, shared by the report (ClaimDoc), the PDF and the email / WhatsApp text
 * so all three say the same thing.
 * Output: greeting ("Dear <contact>,", always on its own line), subject line, body paragraphs, the numbered list of
 * what we ask the supplier to do, and the closing paragraphs.
 */
export function claimLetter({ c, sup, recs, me }: ClaimCtx) {
  const units = unitsOf(recs);
  const where = Array.from(new Set(recs.map((r) => brName(r.loc))));
  const whereTxt = where.length > 1 ? `${where.slice(0, -1).join(', ')} and ${where[where.length - 1]}` : where[0] || 'our branch';
  const when = Array.from(new Set(recs.map((r) => r.at)));
  const fault = recs.some((r) => r.cause === 'Manufacturing fault');
  const pack = recs.some((r) => r.cause === 'Packaging damage');
  return {
    greeting: `Dear ${person(sup) || 'Sir/Madam'},`,
    subject: `Damage claim ${c.id}: ${units} unit${units === 1 ? '' : 's'} worth ${ghs(totalOf(recs))}`,
    paras: [
      `We are writing to make a formal claim for damaged goods supplied by ${c.supplier} to ${COMPANY.name}. The ${units === 1 ? 'item' : `${units} units`} listed in this report ${units === 1 ? 'was' : 'were'} found damaged at ${whereTxt} (recorded ${when.join(', ')}). Each item has been taken out of sellable stock, kept in the condition it was found and set aside for your inspection.`,
      `${pack ? 'The packaging failed to protect the goods, so the damage happened before the items reached our shelves. ' : ''}${fault ? 'Where an item has a manufacturing fault, it did not work as it should from the box, and we ask that it is repaired or replaced like for like under warranty. ' : ''}Under your agreed damage terms (${sup?.terms || 'as agreed between us'}), we ask that you ${remedy(recs).toLowerCase()}.`,
      `The table below gives the details of every item: the record number, where and how the damage was found, the cause, and its value at cost. The total value of this claim is ${ghs(totalOf(recs))}.`,
    ],
    asks: [
      'Confirm the date and time you will collect the items, or arrange a replacement delivery.',
      'Send us your claim reference number so we can match your replacement or credit note to this claim.',
      `${remedy(recs)} within 14 days of this claim, or within the time set in your damage terms.`,
    ],
    close: [
      `Photos and the original delivery documents are available on request. For any questions about this claim, please contact ${me} on ${COMPANY.tel}, quoting claim number ${c.id}.`,
      'Thank you for your prompt attention to this matter.',
    ],
    signoff: ['Yours faithfully,', me, `For ${COMPANY.name}`],
  };
}

/** claimText: the claim as plain text, for an email body or a WhatsApp message. */
export function claimText(ctx: ClaimCtx): string {
  const { c, sup, recs } = ctx;
  const L = claimLetter(ctx);
  return [
    `DAMAGE CLAIM ${c.id}`,
    `From: ${COMPANY.name}, ${COMPANY.addr} · Tel ${COMPANY.tel}`,
    `To: ${c.supplier}${person(sup) ? ` (attn. ${person(sup)})` : ''}`,
    `Date raised: ${c.at}`,
    '',
    L.greeting,
    '',
    L.subject.toUpperCase(),
    '',
    ...L.paras.flatMap((p) => [p, '']),
    'ITEMS',
    ...recs.map((r, i) => `${i + 1}. ${r.qty} × ${r.name} (record ${r.id})\n   ${r.cause} · ${SRC[r.src]} at ${brName(r.loc)} on ${r.at}\n   ${r.note}\n   Value: ${ghs(r.value)}`),
    `Total: ${unitsOf(recs)} unit${unitsOf(recs) === 1 ? '' : 's'} · ${ghs(totalOf(recs))}`,
    '',
    'WE ASK THAT YOU:',
    ...L.asks.map((x, i) => `${i + 1}. ${x}`),
    '',
    ...L.close.flatMap((p) => [p, '']),
    ...L.signoff,
  ].join('\n');
}

/** claimPdf: the claim report as an A4 PDF (lib/pdf lays out the header, table, totals, notes and page numbers). */
export function claimPdf(ctx: ClaimCtx): Promise<Blob> {
  const { c, sup, recs, me } = ctx;
  const L = claimLetter(ctx);
  return renderPdf({
    title: 'Supplier damage claim',
    number: c.id,
    badge: { text: STATUS[c.status], tone: c.status === 'closed' ? 'ok' : c.status === 'draft' ? 'warn' : 'ok' },
    business: { name: COMPANY.name, lines: [COMPANY.addr, `Tel: ${COMPANY.tel}`] },
    meta: [
      ['Supplier', c.supplier], ['Contact', person(sup) || '-'], ['Phone', sup?.phone || '-'], ['Email', sup?.email || '-'],
      ['Supplier address', sup?.addr || '-'], ['Damage terms', sup?.terms || 'As agreed'], ['Claim raised', c.at], ['Prepared by', me],
    ],
    table: {
      cols: [{ label: 'Record', w: 0.11 }, { label: 'Product', w: 0.33 }, { label: 'Qty', w: 0.07, align: 'right' }, { label: 'Branch', w: 0.12 }, { label: 'Cause', w: 0.21 }, { label: 'Value', w: 0.16, align: 'right' }],
      rows: recs.map((r) => [r.id, r.name, String(r.qty), brName(r.loc), r.cause, ghs(r.value)]),
    },
    totals: [['Units', String(unitsOf(recs))], ['Total claim value', ghs(totalOf(recs)), true]],
    // The letter (same wording as the on-screen report), then the item details and the claim history.
    notes: [
      L.greeting,
      L.subject,
      ...L.paras,
      'We ask that you:',
      ...L.asks.map((x, i) => `${i + 1}. ${x}`),
      ...recs.map((r) => `${r.id} · ${SRC[r.src]} at ${brName(r.loc)} on ${r.at}: ${r.note}`),
      ...L.close,
      L.signoff.join(' '),
      ...(c.log.length ? ['Claim history: ' + c.log.map((l) => l.t).join(' | ')] : []),
    ],
    footer: `Damage claim ${c.id} · ${COMPANY.name}`,
  });
}

/** downloadClaim: build the PDF and save it as "Damage-claim-<id>.pdf". */
export async function downloadClaim(ctx: ClaimCtx) {
  downloadBlob(await claimPdf(ctx), `Damage-claim-${ctx.c.id}.pdf`);
}

const td = 'p-2 border border-line align-top';

/** ClaimDoc: the detailed claim report as a printable page (class print-doc). */
export function ClaimDoc(ctx: ClaimCtx) {
  const { c, sup, recs, me } = ctx;
  const L = claimLetter(ctx);
  return (
    <article className="print-doc bg-white rounded-2xl p-8 text-[0.8125rem] text-black flex flex-col gap-5">
      {/* Letterhead: our company on the left, document name, number and status on the right. */}
      <div className="flex justify-between gap-4 pb-4 border-b-2 border-brand flex-wrap">
        <div className="flex gap-3"><CompanyLogo className="w-12 h-12" /><div className="flex flex-col text-xs text-sub"><strong className="text-sm text-black">{COMPANY.name}</strong><span>{COMPANY.addr}</span><span>Tel: {COMPANY.tel}</span></div></div>
        <div className="text-right text-xs flex flex-col gap-0.5"><strong className="text-brand text-base">SUPPLIER DAMAGE CLAIM</strong><span className="font-semibold text-sm">{c.id}</span><span>Raised {c.at}</span><span className="font-semibold">{STATUS[c.status]}</span></div>
      </div>
      {/* Who the claim is for and on what terms. */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-0.5"><span className="text-xs font-semibold uppercase tracking-wide text-muted">To (supplier)</span><b>{c.supplier}</b>{person(sup) && <span>Attn: {person(sup)}</span>}{sup?.addr && <span>{sup.addr}</span>}{sup?.phone && <span>Tel: {sup.phone}</span>}{sup?.email && <span>Email: {sup.email}</span>}</div>
        <div className="flex flex-col gap-0.5"><span className="text-xs font-semibold uppercase tracking-wide text-muted">Claim terms</span><span>{sup?.terms || 'As agreed'}</span><span className="text-xs font-semibold uppercase tracking-wide text-muted mt-2">Requested</span><span>{remedy(recs)}</span></div>
      </div>
      {/* The letter: "Dear <contact>," on its own line, then the subject and the body paragraphs underneath. */}
      <div className="flex flex-col gap-2.5 leading-relaxed">
        <p className="m-0">{L.greeting}</p>
        <p className="m-0 font-semibold">{L.subject}</p>
        {L.paras.map((p, i) => <p key={i} className="m-0">{p}</p>)}
      </div>
      {/* Items: one row per damage record, with where and how it was found. */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse min-w-[560px]">
          <thead><tr className="bg-canvas">{['Record', 'Product', 'Qty', 'Found', 'Cause and details', 'Value'].map((h) => <th key={h} className={cx(td, 'text-left', h === 'Value' && 'text-right')}>{h}</th>)}</tr></thead>
          <tbody>{recs.map((r) => (
            <tr key={r.id}>
              <td className={cx(td, 'whitespace-nowrap')}>{r.id}</td><td className={td}>{r.name}</td><td className={td}>{r.qty}</td>
              <td className={td}>{SRC[r.src]}<br /><span className="text-xs text-muted">{brName(r.loc)} · {r.at}</span></td>
              <td className={td}><b>{r.cause}</b><br /><span className="text-xs">{r.note}</span></td>
              <td className={cx(td, 'text-right whitespace-nowrap')}>{ghs(r.value)}</td>
            </tr>
          ))}</tbody>
          <tfoot><tr><td className={td} colSpan={2}><b>Total</b></td><td className={td}><b>{unitsOf(recs)}</b></td><td className={td} colSpan={2} /><td className={cx(td, 'text-right whitespace-nowrap')}><b>{ghs(totalOf(recs))}</b></td></tr></tfoot>
        </table>
      </div>
      {/* What we ask the supplier to do, the closing paragraphs and the sign-off. */}
      <div className="flex flex-col gap-2.5 leading-relaxed">
        <p className="m-0 font-semibold">We ask that you:</p>
        <ol className="m-0 pl-5 list-decimal flex flex-col gap-1">{L.asks.map((x, i) => <li key={i}>{x}</li>)}</ol>
        {L.close.map((p, i) => <p key={i} className="m-0">{p}</p>)}
        <p className="m-0">{L.signoff.map((x, i) => <span key={i} className={cx('block', i === 1 && 'font-semibold mt-1')}>{x}</span>)}</p>
      </div>
      {c.log.length > 0 && <div className="flex flex-col gap-0.5"><span className="text-xs font-semibold uppercase tracking-wide text-muted">Claim history</span>{c.log.map((l, i) => <span key={i} className="text-xs">• {l.t}</span>)}</div>}
      {/* Sign-off lines for the hand-over of the items. */}
      <div className="grid grid-cols-2 gap-8 mt-4 text-xs">{[`Prepared by: ${me}`, `Received by (${c.supplier}) · Name, signature & date`].map((l) => <div key={l}><span className="block h-10 border-b border-black" />{l}</div>)}</div>
    </article>
  );
}

/**
 * SendClaim: send the claim report to the supplier.
 * Email opens the person's email app with the report already written in (subject + body); WhatsApp opens a chat
 * with the supplier's number and the report as the message. A website cannot attach files to those, so "Download
 * PDF" sits alongside to attach the PDF by hand, and on phones "Share PDF" sends the PDF file itself to WhatsApp,
 * email or any other app through the device's share sheet.
 * Inputs: ctx → the claim; onSent(how) → called after each send so the claim can be marked as sent and logged.
 */
export function SendClaim({ ctx, onSent }: { ctx: ClaimCtx; onSent: (how: string) => void }) {
  const [email, setEmail] = useState(ctx.sup?.email || '');
  const [wa, setWa] = useState(ctx.sup?.whatsapp || ctx.sup?.phone || '');
  const [err, setErr] = useState('');
  const subject = `Damage claim ${ctx.c.id} · ${COMPANY.name}`;
  const body = claimText(ctx);
  // Share sheet with a file attachment: phones and some desktop browsers only.
  const canShareFiles = typeof navigator !== 'undefined' && !!navigator.canShare && navigator.canShare({ files: [new File([''], 'x.pdf', { type: 'application/pdf' })] });
  const byEmail = () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setErr('Enter the supplier’s email address.');
    window.location.href = `mailto:${encodeURIComponent(email.trim())}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    onSent(`by email to ${email.trim()}`);
  };
  const byWa = () => {
    const n = ghPhone(wa);
    if (n.length < 11) return setErr('Enter the supplier’s WhatsApp number.');
    window.open(`https://wa.me/${n}?text=${encodeURIComponent(body)}`, '_blank', 'noopener');
    onSent(`by WhatsApp to ${wa.trim()}`);
  };
  const share = async () => {
    try {
      const file = new File([await claimPdf(ctx)], `Damage-claim-${ctx.c.id}.pdf`, { type: 'application/pdf' });
      await navigator.share({ files: [file], title: subject, text: `Damage claim ${ctx.c.id} from ${COMPANY.name}` });
      onSent('by sharing the PDF');
    } catch { /* the person closed the share sheet */ }
  };
  return (
    <section aria-label="Send claim to supplier" className="no-print flex flex-col gap-3 p-4 rounded-2xl bg-canvas">
      <b className="text-sm">Send claim {ctx.c.id} to {ctx.c.supplier}</b>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs font-semibold flex flex-col gap-1">Supplier email
          <div className="flex gap-2"><input type="email" value={email} onChange={(e) => { setEmail(e.target.value); setErr(''); }} placeholder="claims@supplier.com" className="field py-2 font-normal flex-1 min-w-0" /><button onClick={byEmail} className="btn-dark min-h-10 text-xs flex-none">✉ Send by email</button></div>
        </label>
        <label className="text-xs font-semibold flex flex-col gap-1">Supplier WhatsApp
          <div className="flex gap-2"><input type="tel" value={wa} onChange={(e) => { setWa(e.target.value); setErr(''); }} placeholder="024 000 0000" className="field py-2 font-normal flex-1 min-w-0" /><button onClick={byWa} className="min-h-10 px-4 rounded-full text-xs font-semibold text-white flex-none" style={{ background: '#1f7a3a' }}>WhatsApp</button></div>
        </label>
      </div>
      {err && <span role="alert" className="text-sm text-danger">{err}</span>}
      <div className="flex gap-2 flex-wrap items-center">
        <button onClick={() => downloadClaim(ctx)} className="btn-ghost min-h-9 text-xs">⬇ Download PDF to attach</button>
        {canShareFiles && <button onClick={share} className="btn-ghost min-h-9 text-xs">Share PDF…</button>}
      </div>
      <span className="text-xs text-muted">Email and WhatsApp open with the full claim report written in. To include the PDF, download it and attach it before you send{canShareFiles ? ', or use Share PDF' : ''}.</span>
    </section>
  );
}

/**
 * ClaimPreview: full-screen preview of the claim report with Print, Download and Send.
 * Rendered into <body> (a portal) so that, while it is open, print CSS (.print-portal in index.css) hides the app
 * behind it and only the report prints. Inputs: ctx; send → open with the send panel showing; onSent; onClose.
 */
export function ClaimPreview({ ctx, send, onSent, onClose }: { ctx: ClaimCtx; send?: boolean; onSent: (how: string) => void; onClose: () => void }) {
  const [showSend, setShowSend] = useState(!!send);
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={`Damage claim ${ctx.c.id}`} className="print-portal print-static fixed inset-0 z-[600] bg-black/60 overflow-y-auto p-4 sm:p-8">
      <div className="max-w-[860px] mx-auto flex flex-col gap-3">
        <div className="no-print flex gap-2 flex-wrap justify-end">
          <button onClick={() => window.print()} className="btn bg-white text-black">🖨 Print claim</button>
          <button onClick={() => downloadClaim(ctx)} className="btn bg-white text-black">⬇ Download claim (PDF)</button>
          <button onClick={() => setShowSend((v) => !v)} aria-expanded={showSend} className="btn bg-white text-black">Send to supplier</button>
          <button onClick={onClose} className="btn bg-white text-black"><span className="x-red text-lg leading-none" aria-hidden>×</span>Close</button>
        </div>
        {showSend && <SendClaim ctx={ctx} onSent={onSent} />}
        <ClaimDoc {...ctx} />
      </div>
    </div>,
    document.body,
  );
}
