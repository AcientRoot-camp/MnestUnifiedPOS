// Supplier claim tracking (Damages & suppliers → Supplier claims and Track claims).
//
// Every claim moves through the same steps, and each step records who did it, when, and the key detail:
//   1 Claim prepared (company) → 2 Sent to supplier (company) → 3 Items handed over: the supplier collected them or
//   the company delivered / couriered them (company + supplier) → 4 Supplier confirmed receipt, with their reference
//   number (supplier) → 5 Supplier decision: replace, repair, credit note or reject (supplier) → 6 Received back: the
//   replacement / repaired items into stock, the credit note recorded, or a rejected claim written off (company)
//   → 7 Closed.
// ClaimProgress draws the steps; NextStep is the form for the step that is due; ClaimTimeline lists what happened,
// labelled by who acted (company or supplier). Damages.tsx applies each step (claim, damage records and stock).
import { useState } from 'react';
import { brName, type Claim, type ClaimEvent, type ClaimStep, type Damage } from '../../data/catalogue';
import { cx, ghs } from '../../lib/format';

/** The steps in order: label, who acts (shown as a badge), and the short status line shown while it is the next step. */
export const STEPS: { id: ClaimStep; label: string; party: 'Company' | 'Supplier' | 'Both'; waiting: string }[] = [
  { id: 'drafted', label: 'Claim prepared', party: 'Company', waiting: 'Prepare the claim' },
  { id: 'sent', label: 'Sent to supplier', party: 'Company', waiting: 'Send the claim to the supplier' },
  { id: 'handed', label: 'Items handed over', party: 'Both', waiting: 'Hand the items to the supplier' },
  { id: 'sup_received', label: 'Supplier received items', party: 'Supplier', waiting: 'Waiting for the supplier to confirm receipt' },
  { id: 'outcome', label: 'Supplier decision', party: 'Supplier', waiting: 'Waiting for the supplier’s decision' },
  { id: 'returned', label: 'Received back', party: 'Company', waiting: 'Waiting for the replacement or credit note' },
  { id: 'closed', label: 'Closed', party: 'Company', waiting: 'Close the claim' },
];
const ORDER = STEPS.map((s) => s.id);
const OUTCOME: Record<NonNullable<Claim['outcome']>, string> = { replaced: 'Replace the items', repaired: 'Repair the items', credit: 'Credit note', rejected: 'Claim rejected' };

/**
 * trackOf: a claim's step history. Claims made before tracking existed have no track, so one is rebuilt from their
 * status and log (so old claims still show the right progress).
 */
export function trackOf(c: Claim): ClaimEvent[] {
  if (c.track?.length) return c.track;
  const done: ClaimStep[] = ['drafted'];
  if (c.status !== 'draft') done.push('sent');
  if (c.status === 'collected' || c.status === 'closed') done.push('handed', 'sup_received');
  if (c.status === 'closed') done.push('outcome', 'returned', 'closed');
  return done.map((step, i) => ({ step, at: i === 0 ? c.at : '', ts: 0, by: '', note: i === 0 ? 'Claim drafted' : undefined }));
}
/** The latest step reached, and the next step due ('' when the claim is closed). */
export function stageOf(c: Claim): { done: ClaimStep; next: ClaimStep | '' } {
  const t = trackOf(c);
  const done = t.reduce<ClaimStep>((a, e) => (ORDER.indexOf(e.step) > ORDER.indexOf(a) ? e.step : a), 'drafted');
  const i = ORDER.indexOf(done);
  return { done, next: i >= ORDER.length - 1 ? '' : ORDER[i + 1] };
}
/** Short summary status for a step (keeps the claim's existing status field in step). */
export const statusFor = (s: ClaimStep): Claim['status'] => (s === 'drafted' ? 'draft' : s === 'sent' ? 'sent' : s === 'returned' || s === 'closed' ? 'closed' : 'collected');

/** ClaimProgress: the seven steps as a progress line; done steps are filled, the next one is outlined. */
export function ClaimProgress({ c }: { c: Claim }) {
  const { done, next } = stageOf(c);
  const di = ORDER.indexOf(done);
  return (
    <ol aria-label={`Claim ${c.id} progress`} className="m-0 p-0 list-none grid grid-cols-7 gap-1">
      {STEPS.map((s, i) => {
        const isDone = i <= di;
        const isNext = s.id === next;
        return (
          <li key={s.id} aria-current={isNext ? 'step' : undefined} className="flex flex-col items-center gap-1 text-center min-w-0">
            <span className="w-full flex items-center">
              <span className={cx('h-0.5 flex-1', i === 0 ? 'invisible' : i <= di ? 'bg-brand' : 'bg-line')} />
              <span className={cx('w-6 h-6 rounded-full flex-none flex items-center justify-center text-[0.6875rem] font-bold', isDone ? 'bg-brand text-white' : isNext ? 'border-2 border-brand text-brand bg-white' : 'border-2 border-line text-muted bg-white')}>{isDone ? '✓' : i + 1}</span>
              <span className={cx('h-0.5 flex-1', i === STEPS.length - 1 ? 'invisible' : i < di ? 'bg-brand' : 'bg-line')} />
            </span>
            <span className={cx('text-[0.6875rem] leading-tight', isDone ? 'text-black font-semibold' : isNext ? 'text-brand font-semibold' : 'text-muted')}>{s.label}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** What a step changes on the claim (besides adding the event). */
export type StepPatch = Partial<Pick<Claim, 'handover' | 'supRef' | 'outcome' | 'cn' | 'credit' | 'waybill'>>;

/**
 * NextStep: the form for the step that is due, with the details that step needs.
 * Inputs: c → the claim; recs → its damage records; onSend → opens the send panel (for "Sent to supplier");
 *         onStep(step, note, patch) → records the step (Damages.tsx updates the claim, damage records and stock).
 */
export function NextStep({ c, recs, onSend, onStep }: { c: Claim; recs: Damage[]; onSend: () => void; onStep: (s: ClaimStep, note: string, patch?: StepPatch) => void }) {
  const { next } = stageOf(c);
  const [how, setHow] = useState<'collected' | 'delivered'>('collected');
  const [who, setWho] = useState('');
  const [ref, setRef] = useState('');
  const [out, setOut] = useState<NonNullable<Claim['outcome']>>('replaced');
  const [cn, setCn] = useState('');
  const [amt, setAmt] = useState('');
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');
  if (!next) return <span className="text-sm text-ok font-semibold">✓ Claim closed · nothing left to do</span>;
  const step = STEPS.find((s) => s.id === next)!;
  const field = 'field py-2 font-normal';
  const lab = 'text-xs font-semibold flex flex-col gap-1';
  const total = recs.reduce((a, r) => a + r.value, 0);
  const go = () => {
    setErr('');
    if (next === 'handed') {
      if (!who.trim()) return setErr(how === 'collected' ? 'Type who collected the items for the supplier.' : 'Type the courier, driver or waybill number.');
      return onStep('handed', how === 'collected' ? `Collected by ${who.trim()} for ${c.supplier}` : `Sent to ${c.supplier} by ${who.trim()}`, { handover: how, waybill: how === 'delivered' ? who.trim() : undefined });
    }
    if (next === 'sup_received') return onStep('sup_received', `${c.supplier} confirmed they have the items${ref.trim() ? ` · their reference ${ref.trim()}` : ''}`, { supRef: ref.trim() || undefined });
    if (next === 'outcome') return onStep('outcome', `${c.supplier} decision: ${OUTCOME[out]}${note.trim() ? ` · ${note.trim()}` : ''}`, { outcome: out });
    if (next === 'returned') {
      if (c.outcome === 'credit') {
        const n = parseFloat(amt);
        if (!cn.trim() || !(n > 0)) return setErr('Type the credit note number and amount.');
        return onStep('returned', `Credit note ${cn.trim()} for ${ghs(n)} received from ${c.supplier}`, { cn: cn.trim(), credit: n });
      }
      if (c.outcome === 'rejected') return onStep('returned', `Claim rejected by ${c.supplier}${note.trim() ? ` · ${note.trim()}` : ''} · items written off as our loss`);
      return onStep('returned', `${c.outcome === 'repaired' ? 'Repaired items' : 'Replacements'} received from ${c.supplier} and added back to stock${note.trim() ? ` · ${note.trim()}` : ''}`);
    }
    if (next === 'closed') return onStep('closed', `Claim closed${note.trim() ? ` · ${note.trim()}` : ''}`);
  };
  return (
    <div className="flex flex-col gap-3 p-4 rounded-2xl bg-canvas">
      <div className="flex items-center gap-2 flex-wrap"><span className="text-sm font-semibold">Next step · {step.label}</span><Party p={step.party} /></div>
      {next === 'sent' && <button onClick={onSend} className="btn-dark min-h-10 text-xs w-fit">Send claim to supplier (email or WhatsApp)</button>}
      {next === 'handed' && <>
        <div role="radiogroup" aria-label="How the items reach the supplier" className="flex gap-2 flex-wrap">{([['collected', 'Supplier collected them'], ['delivered', 'We delivered / couriered them']] as const).map(([k, l]) => <button key={k} role="radio" aria-checked={how === k} onClick={() => setHow(k)} className={cx('text-xs font-semibold px-3 py-2 rounded-full border', how === k ? 'bg-black text-white border-black' : 'bg-white border-line')}>{l}</button>)}</div>
        <label className={lab}>{how === 'collected' ? 'Collected by (name of the supplier’s driver or agent)' : 'Courier, driver or waybill number'}<input value={who} onChange={(e) => setWho(e.target.value)} className={field} placeholder={how === 'collected' ? 'e.g. Kofi, Nasco van GT-2231-20' : 'e.g. VIP Courier · waybill 55120'} /></label>
      </>}
      {next === 'sup_received' && <label className={lab}>Supplier’s claim reference number (optional)<input value={ref} onChange={(e) => setRef(e.target.value)} className={field} placeholder="e.g. NAS-RMA-0412" /></label>}
      {next === 'outcome' && <>
        <div role="radiogroup" aria-label="Supplier decision" className="flex gap-2 flex-wrap">{(Object.keys(OUTCOME) as NonNullable<Claim['outcome']>[]).map((k) => <button key={k} role="radio" aria-checked={out === k} onClick={() => setOut(k)} className={cx('text-xs font-semibold px-3 py-2 rounded-full border', out === k ? (k === 'rejected' ? 'bg-danger text-white border-danger' : 'bg-black text-white border-black') : 'bg-white border-line')}>{OUTCOME[k]}</button>)}</div>
        <label className={lab}>Note (optional)<input value={note} onChange={(e) => setNote(e.target.value)} className={field} placeholder="e.g. replacements due Friday" /></label>
      </>}
      {next === 'returned' && c.outcome === 'credit' && <div className="grid gap-2 sm:grid-cols-2">
        <label className={lab}>Credit note number<input value={cn} onChange={(e) => setCn(e.target.value)} className={field} placeholder="e.g. CN-8812" /></label>
        <label className={lab}>Credit amount (GHS)<input inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value.replace(/[^\d.]/g, ''))} className={field} placeholder={total.toFixed(2)} /></label>
      </div>}
      {next === 'returned' && c.outcome !== 'credit' && <>
        <span className="text-xs text-sub">{c.outcome === 'rejected' ? 'The supplier rejected the claim. Saving writes these items off as our loss.' : `Saving adds the ${c.outcome === 'repaired' ? 'repaired items' : 'replacements'} back into stock: ${recs.map((r) => `${r.qty} × ${r.name} at ${brName(r.loc)}`).join(', ')}.`}</span>
        <label className={lab}>Note (optional)<input value={note} onChange={(e) => setNote(e.target.value)} className={field} placeholder="e.g. checked and working" /></label>
      </>}
      {next === 'closed' && <label className={lab}>Closing note (optional)<input value={note} onChange={(e) => setNote(e.target.value)} className={field} /></label>}
      {err && <span role="alert" className="text-sm text-danger">{err}</span>}
      {next !== 'sent' && <button onClick={go} className="btn-primary min-h-10 text-xs w-fit">Save · {step.label}</button>}
    </div>
  );
}

/** Who acted: Company (teal), Supplier (blue) or Both. */
export const Party = ({ p }: { p: 'Company' | 'Supplier' | 'Both' }) => <span className={cx('text-[0.6875rem] font-semibold px-2 py-0.5 rounded-full', p === 'Supplier' ? 'bg-blue-100 text-blue-900' : p === 'Both' ? 'bg-amber-100 text-amber-900' : 'bg-brand-50 text-brand')}>{p === 'Both' ? 'Company & supplier' : p}</span>;

/** ClaimTimeline: every recorded step of a claim, newest last, each with who acted, when and the detail. */
export function ClaimTimeline({ c }: { c: Claim }) {
  const t = trackOf(c).filter((e) => e.at || e.note);
  if (!t.length) return null;
  return (
    <ol aria-label={`Claim ${c.id} history`} className="m-0 p-0 list-none flex flex-col gap-1.5">
      {t.map((e, i) => { const s = STEPS.find((x) => x.id === e.step)!; return (
        <li key={i} className="flex gap-2 items-start text-xs"><span className="mt-1 w-2 h-2 rounded-full bg-brand flex-none" /><span className="flex-1"><b>{s.label}</b>{e.note ? ` · ${e.note}` : ''}<span className="text-muted">{[e.by, e.at].filter(Boolean).length ? ` · ${[e.by, e.at].filter(Boolean).join(' · ')}` : ''}</span></span><Party p={s.party} /></li>
      ); })}
    </ol>
  );
}
