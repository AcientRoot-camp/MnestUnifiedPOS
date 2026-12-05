// The supplier account: new products and goods arriving from suppliers, damaged goods going back, claims and the
// supplier book.
import { useState, type ReactNode } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { BRS, CATS0, DAMAGES0, PRODUCTS0, brName, now, type Category, type Damage, type Product } from '../../data/catalogue';
import { PEOPLE } from '../../data/nav';
import { usePersist } from '../../lib/persist';
import { SUP_KEY, SUPS0, type Sup } from '../../data/suppliers';
import { ScanPick } from '../catalogue/ScanStock';
import Icon from '../../components/Icon';
import { barcodeCheck, nextShopBarcode, ownerOf } from '../../lib/barcode';
import { claimCodes, serverShopCode } from '../../lib/serverSync';
import { secLog } from '../../lib/sec';
import { useSession } from '../../lib/session';
import { cx, ghs } from '../../lib/format';
import { Card, Pills, T } from '../finance/shared';
import { Head, Msg } from '../money/ui';
import AddSupplierForm from './SupplierForm';

type GI = { id: string; sup: string; ref: string; to: string; lines: { name: string; qty: number; cost: number }[]; note: string; at: string; by: string };
type SClaim = { id: string; supplier: string; what: string; cause: string; want: string; qty: number; amt: number; ref: string; note: string; status: 'open' | 'chased' | 'replaced' | 'settled'; at: string; ts: number; log: { t: string }[] };
const TABS: [string, string][] = [['', 'Overview'], ['in', 'New Product/Goods'], ['out', 'Damages out'], ['claims', 'Claims'], ['book', 'Supplier details'], ['manage', 'Manage suppliers']];
const CAUSE: [string, Damage['liable']][] = [['Packaging damage', 'supplier'], ['Manufacturing fault', 'supplier'], ['Expired or spoilt', 'supplier'], ['Handling in transit', 'transport'], ['Storage conditions', 'us']];

/** Suppliers page. No inputs: the tab comes from the address (/suppliers/<tab>). */
export default function Suppliers() {
  const { tab = '' } = useParams();
  const nav = useNavigate();
  const { session } = useSession();
  const role = session?.role ?? 'superuser';
  const SU = role === 'superuser';
  const me = PEOPLE[role].name;
  const [sups, setSups] = usePersist<Sup[]>(SUP_KEY, SUPS0);
  const [P, setP] = usePersist<Product[]>('ecompos.products2', PRODUCTS0);
  const [D, setD] = usePersist<Damage[]>('ecompos.damages2', DAMAGES0);
  const [G, setG] = usePersist<GI[]>('ecompos.goodsIn2', [{ id: 'GI-0101', sup: 'Nasco Electronics', ref: 'NAS-INV-88190', to: 'wh', lines: [{ name: 'Nasco 43" Smart Android TV', qty: 24, cost: 2799 }, { name: 'Nasco 138L Single-Door Fridge', qty: 18, cost: 2319 }], note: '', at: '15 Nov 10:20', by: 'Ebenezer Mensah' }]);
  const [C, setC] = usePersist<SClaim[]>('ecompos.supClaims2', [{ id: 'SC-0012', supplier: 'Hisense Ghana', what: '3 × Hisense 205L Double-Door Fridge', cause: 'Short delivery', want: 'Replacement', qty: 3, amt: 10317, ref: 'DN-4471', note: '3 fridges missing from the delivery', status: 'open', at: '2 Nov', ts: Date.now() - 18 * 864e5, log: [{ t: 'Claim raised by Ebenezer Mensah · 2 Nov' }] }]);
  const [msg, setMsg] = useState('');
  const active = sups.filter((s) => s.status === 'active');
  const gTotal = G.reduce((a, g) => a + g.lines.reduce((x, l) => x + l.qty * l.cost, 0), 0);
  const openC = C.filter((c) => c.status !== 'settled');
  const go = (t: string) => nav(t ? `/suppliers/${t}` : '/suppliers');
  /**
   * Saves a received delivery. Inputs: the delivery record, products that are new to the system (they already carry
   * their stock, so they are not topped up again) and new shelf prices by product name (Admin only).
   */
  const receive = (g: GI, made: Product[], prices: Record<string, number>) => {
    setG((x) => [g, ...x]);
    setP((x) => [...made, ...x.map((p) => {
      const l = g.lines.find((y) => y.name === p.name);
      if (!l) return p;
      const priced = prices[p.name] ? { ...p, price: prices[p.name] } : p;
      return g.to === 'wh' ? { ...priced, wh: p.wh + l.qty } : { ...priced, stock: { ...p.stock, [g.to]: p.stock[g.to as 'osu'] + l.qty } };
    })]);
    const k = Object.keys(prices).length;
    setMsg(`${g.id} received · ${g.lines.reduce((a, l) => a + l.qty, 0)} units added to ${brName(g.to)}${made.length ? ` · ${made.length} new product${made.length === 1 ? '' : 's'} ${SU ? 'added to the catalogue' : 'sent to the Admin for approval'}` : ''}${k ? ` · ${k} shelf price${k === 1 ? '' : 's'} changed` : ''}`);
  };
  // "New product" and "Goods in" are now one screen; old links and bookmarks to /suppliers/new still work.
  if (tab === 'new') return <Navigate to="/suppliers/in" replace />;

  return (
    <>
      <Head title={SU ? 'Supplier account' : 'Suppliers'} sub="New products and goods from your suppliers, damaged goods back out to them, claims, and the supplier book itself."><span className="text-xs text-muted text-right">{SU ? `All ${BRS.length} branches and the warehouse` : brName(session?.branch ?? 'osu')}<br />{active.length} active suppliers</span></Head>
      <Pills opts={TABS.filter(([k]) => k !== 'manage' || SU)} value={tab} onChange={go} />
      <Msg text={msg} onClose={() => setMsg('')} />

      {tab === '' && (
        <>
          <div className="grid gap-3 grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">{[['New Product/Goods', ghs(gTotal), `${G.length} deliveries received`], ['Damaged out', ghs(D.reduce((a, d) => a + d.value, 0)), `${D.length} damage records · value at cost`], ['Open claims', String(openC.length), openC.length ? `${ghs(openC.reduce((a, c) => a + c.amt, 0))} claimed` : 'Nothing outstanding'], ['Ready to report', String(D.filter((d) => d.status === 'reported' && d.liable === 'supplier').length), D.some((d) => d.status === 'reported' && d.liable === 'supplier') ? 'Supplier-liable damage not yet sent' : 'All reported']].map(([l, v, n]) => <div key={l} className="card p-5 flex flex-col gap-1"><span className="text-[0.8125rem] text-muted">{l}</span><strong className="text-[1.625rem] font-medium tracking-tightest">{v}</strong><span className="text-xs text-sub">{n}</span></div>)}</div>
          <div className="grid gap-6 lg:grid-cols-2">
            <Card title="Into the company">{G.map((g) => <div key={g.id} className="flex justify-between gap-2 text-sm py-1 border-b border-line last:border-0"><span><b>{g.sup}</b><br /><span className="text-xs text-muted">{g.id} · {g.lines.length} lines · {brName(g.to)} · {g.at}</span></span><b>{ghs(g.lines.reduce((x, l) => x + l.qty * l.cost, 0))}</b></div>)}<span className="text-xs text-muted">New stock from suppliers, with what it cost.</span></Card>
            <Card title="Out of the company">{D.slice(0, 6).map((d) => <div key={d.id} className="flex justify-between gap-2 text-sm py-1 border-b border-line last:border-0"><span><b>{d.qty} × {d.name}</b><br /><span className="text-xs text-muted">{d.id} · {d.supplier}</span></span><span className="pill bg-canvas">{d.status.replace('_', ' ')}</span></div>)}<span className="text-xs text-muted">Damaged goods leaving the store, and where each one stands.</span></Card>
          </div>
        </>
      )}

      {tab === 'in' && <GoodsIn sups={active} P={P} onSave={receive} me={me} SU={SU} n={G.length} />}
      {tab === 'out' && <DamageOut P={P} me={me} onSave={(d, report) => { setD((x) => [d, ...x]); setP((x) => x.map((p) => (p.name === d.name ? { ...p, stock: { ...p.stock, [d.loc]: Math.max(0, p.stock[d.loc as 'osu'] - d.qty) } } : p))); if (report) setC((x) => [{ id: 'SC-00' + (13 + x.length), supplier: d.supplier, what: `${d.qty} × ${d.name}`, cause: d.cause, want: 'Replacement', qty: d.qty, amt: d.value, ref: d.id, note: d.note, status: 'open', at: now(), ts: Date.now(), log: [{ t: `Claim raised by ${me} · ${now()}` }] }, ...x]); setMsg(`${d.id} recorded${report ? ' and reported to ' + d.supplier : ''}`); }} n={D.length} />}
      {tab === 'claims' && (
        <>
          <NewClaim sups={active} D={D.filter((d) => d.status === 'reported' && !C.some((c) => c.ref === d.id))} P={P} onSave={(c) => { setC((x) => [{ ...c, id: 'SC-00' + (13 + x.length), log: [{ t: `Claim raised by ${me} · ${now()}` }] }, ...x]); setMsg('Claim raised and emailed to the supplier'); }} />
          <Card title="Supplier claims" sub={`${openC.length} open · oldest first`}>
            {!C.length && <span className="text-sm text-muted">No claim has been raised yet. Raise one above, or report a damage under Damages out.</span>}
            {C.map((c) => { const age = Math.floor((Date.now() - c.ts) / 864e5); const t = sups.find((s) => s.name === c.supplier)?.terms; const up = (p: Partial<SClaim>, l: string) => setC((x) => x.map((y) => (y.id === c.id ? { ...y, ...p, log: [...y.log, { t: `${l} · ${me} · ${now()}` }] } : y))); return (
              <div key={c.id} className="p-4 rounded-2xl border border-line flex flex-col gap-1.5">
                <div className="flex justify-between gap-2 flex-wrap"><span className="text-sm"><b>{c.id} · {c.supplier}</b><br /><span className="text-xs text-muted">{c.what} · {c.cause} · raised {c.at} · {age} days ago</span></span><span className={cx('pill', c.status === 'settled' ? 'bg-green-100 text-green-800' : c.status === 'replaced' ? 'bg-blue-100 text-blue-900' : 'bg-amber-100 text-amber-900')}>{{ open: 'Open', chased: 'Chased', replaced: 'Replacement received', settled: 'Settled' }[c.status]}</span></div>
                <span className="text-xs text-muted">Their terms: {t}</span>
                {age > 14 && c.status !== 'settled' && <span className="text-xs text-danger">Open more than two weeks. Worth chasing.</span>}
                {c.log.map((l, i) => <span key={i} className="text-xs text-sub">• {l.t}</span>)}
                {c.status !== 'settled' && <div className="flex gap-2 flex-wrap">{c.status !== 'replaced' && <><button onClick={() => up({ status: 'chased' }, 'Chased by email and SMS')} className="btn-ghost min-h-9 text-xs">Chase the supplier</button><button onClick={() => up({ status: 'replaced' }, 'Replacement received')} className="btn-dark min-h-9 text-xs">Replacement received</button></>}<button onClick={() => up({ status: 'settled' }, 'Closed as settled')} className="btn-primary min-h-9 text-xs">Close as settled</button></div>}
              </div>
            ); })}
          </Card>
        </>
      )}
      {tab === 'book' && <Book sups={sups} G={G} C={C} D={D} />}
      {tab === 'manage' && SU && <Manage sups={sups} setSups={setSups} me={me} />}
    </>
  );
}

/**
 * One line of the delivery being entered. qty, cost and price are kept as the typed text, so decimals such as "12.5"
 * can be typed. fresh is set for a product that is not in the system yet (it is created when the delivery is received).
 */
type DLine = { name: string; qty: string; cost: string; price: string; fresh?: { id: string; cat: string; barcode: string } };
/** The empty "New product" form. */
const NP0 = { cost: '', price: '', qty: '', cat: 'TV', barcode: '', err: '' };
/** Typed text → number (0 when empty or not a number). */
const num = (v: string) => parseFloat(v) || 0;
/** Keeps only the characters a number may contain. */
const digits = (v: string) => v.replace(/[^\d.]/g, '');

/**
 * New Product/Goods: record a delivery from a supplier. Items already in the system are added by scanning an item or
 * carton, or by searching their name. A product that is new to the system is described under "New product" and added
 * to the same delivery.
 * Inputs: active suppliers, all products, onSave(delivery, new products, changed shelf prices), the user's name, SU
 * (Admin) and n (deliveries so far, for the number). Costs of products already in the system are the Admin's only;
 * only the Admin changes their shelf price; new products from anyone else wait for the Admin's approval.
 */
function GoodsIn({ sups, P, onSave, me, SU, n }: { sups: Sup[]; P: Product[]; onSave: (g: GI, made: Product[], prices: Record<string, number>) => void; me: string; SU: boolean; n: number }) {
  const [sup, setSup] = useState(sups[0]?.name ?? '');
  const [ref, setRef] = useState('');
  const [to, setTo] = useState('wh');
  const [lines, setLines] = useState<DLine[]>([]);
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');
  const [np, setNp] = useState(NP0);
  const [npInfo, setNpInfo] = useState('');
  /** The text in the "Scan what arrived" box. It is also the name of a new product being entered. */
  const [find, setFind] = useState('');
  const [busy, setBusy] = useState(false);
  const [cats] = usePersist<Category[]>('ecompos.cats2', CATS0);
  const s = sups.find((x) => x.name === sup);
  /** Products that can be received: approved and physical. */
  const live = P.filter((p) => p.status === 'live' && p.track !== 'digital');
  const lineFor = (p: Product, qty: number): DLine => ({ name: p.name, qty: String(qty), cost: String(p.cost), price: String(p.price) });
  /** Chosen from the search or the look-alike names: add a line of 1, unless the product is already there. */
  const add = (p: Product, qty = 1) => setLines((L) => (L.some((l) => l.name === p.name) ? L : [...L, lineFor(p, qty)]));
  /** Scanned: each read adds the item (or the whole carton) to its line. */
  const scanned = (p: Product, k: number) => setLines((L) => (L.some((l) => l.name === p.name) ? L.map((l) => (l.name === p.name ? { ...l, qty: String(Math.round((num(l.qty) + k) * 1000) / 1000) } : l)) : [...L, lineFor(p, k)]));
  const setLine = (i: number, v: Partial<DLine>) => { setLines((L) => L.map((x, j) => (j === i ? { ...x, ...v } : x))); setErr(''); };
  const setNew = (v: Partial<typeof NP0>) => { setNp((x) => ({ ...x, err: '', ...v })); setErr(''); };
  /** A barcode that matches nothing receivable. Output: the message to show; a truly new code goes to "New product". */
  const unknownCode = (code: string) => {
    const owner = ownerOf(P, code);
    if (owner) return `Barcode ${code} belongs to ${owner.name}, which cannot be received yet (${owner.status !== 'live' ? 'it is waiting for approval' : 'it is a digital product'}).`;
    setNew({ barcode: code });
    return `Barcode ${code} is new. Type the product’s name in the box above and fill in “New product” below; it will be saved with this barcode.`;
  };
  /** Checks the new product's details and puts it on the delivery. */
  const addNew = () => {
    const name = find.trim();
    const fail = (m: string) => setNp({ ...np, err: m });
    if (/^\d{8,14}$/.test(name)) return fail('That is a barcode. Press Enter in the box above to look it up, then type the product’s name there.');
    if (name.length < 2) return fail('Type the product’s name in the “Scan what arrived” box above.');
    if ([...P, ...lines].some((x) => x.name.toLowerCase() === name.toLowerCase())) return fail('A product with this name is already in the system or in this delivery. Tap it in the list above.');
    if (!(num(np.price) > 0)) return fail('Enter the shelf price.');
    if (!(parseInt(np.qty, 10) > 0)) return fail('Enter how many arrived.');
    if (np.barcode) {
      const chk = barcodeCheck(np.barcode, P);
      if (chk.block) return fail(chk.msg);
      if (lines.some((l) => l.fresh?.barcode === np.barcode)) return fail('Another new product in this delivery has that barcode.');
    }
    setLines([...lines, { name, qty: String(parseInt(np.qty, 10)), cost: String(num(np.cost)), price: String(num(np.price)), fresh: { id: 'p' + Date.now(), cat: np.cat, barcode: np.barcode } }]);
    setNp({ ...NP0, cat: np.cat });
    setFind('');
    setErr('');
    setNpInfo(`${name} added to this delivery.`);
  };
  const clearAll = () => { setLines([]); setRef(''); setNote(''); setErr(''); setNp(NP0); setNpInfo(''); setFind(''); };
  /** "Receive into stock": check everything, create the new products (with their barcodes) and save the delivery. */
  const receive = async () => {
    // Half-entered new products would otherwise be lost without a word.
    if (np.cost || np.price || np.qty || np.barcode) return setErr('You have started a new product but not added it. Tap “Add to this delivery” or “Clear new product”.');
    if (!lines.length || lines.some((l) => !(num(l.qty) > 0))) return setErr('Add each item with a quantity above 0.');
    if (lines.some((l) => (l.fresh || SU) && !(num(l.price) > 0))) return setErr('Give each item a shelf price above 0.');
    setBusy(true);
    setErr('');
    const made: Product[] = [];
    const prices: Record<string, number> = {};
    for (const l of lines) {
      if (!l.fresh) {
        const p = P.find((x) => x.name === l.name);
        if (SU && p && num(l.price) !== p.price) prices[l.name] = num(l.price);
        continue;
      }
      if (P.some((p) => p.name.toLowerCase() === l.name.toLowerCase())) { setBusy(false); return setErr(`${l.name} was added to the system while you were entering this delivery. Remove it and search for it instead.`); }
      // Same barcode rules as Products: the pack's code, else a shop code; the server refuses codes used elsewhere.
      const code = l.fresh.barcode || (await serverShopCode()) || nextShopBarcode([...P, ...made]);
      const clash = await claimCodes(l.fresh.id, l.name, [code]);
      if (clash) { setBusy(false); return setErr(`${l.name}: ${clash}`); }
      const q = num(l.qty);
      made.push({ id: l.fresh.id, name: l.name, cat: l.fresh.cat, sku: 'SKU-' + l.fresh.id.slice(-6), barcode: code, price: num(l.price), cost: num(l.cost), stock: { osu: to === 'osu' ? q : 0, legon: to === 'legon' ? q : 0, adum: to === 'adum' ? q : 0 }, wh: to === 'wh' ? q : 0, reserved: 0, reorder: 5, sold30: 0, web: true, pos: true, status: SU ? 'live' : 'pending', desc: '', supplier: sup, track: 'batch', scope: 'all', by: me, when: now(), isNew: true });
    }
    // Zero Trust: only the Admin sets the cost of a product already in the system. Anyone else's delivery takes it from
    // the product record, whatever the screen held.
    const costOf = (l: DLine) => (SU || l.fresh ? num(l.cost) : P.find((p) => p.name === l.name)?.cost ?? 0);
    const id = 'GI-0' + (102 + n);
    Object.entries(prices).forEach(([name, v]) => secLog('Shelf price changed', `${me} · ${name} · ${ghs(P.find((p) => p.name === name)?.price ?? 0)} → ${ghs(v)} on delivery ${id}`, 'low', me));
    onSave({ id, sup, ref, to, lines: lines.map((l) => ({ name: l.name, qty: num(l.qty), cost: costOf(l) })), note, at: now(), by: me }, made, prices);
    clearAll();
    setBusy(false);
  };
  const total = lines.reduce((a, l) => a + num(l.qty) * num(l.cost), 0);
  const units = Math.round(lines.reduce((a, l) => a + num(l.qty), 0) * 1000) / 1000;
  const npC = num(np.cost), npP = num(np.price);
  /** − / + beside "How many arrived". */
  const bump = (i: number, by: number) => setLine(i, { qty: String(Math.max(0, Math.round((num(lines[i].qty) + by) * 1000) / 1000)) });
  /** Brings a step into view (without the gliding movement for people who have asked for less motion). */
  const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  const lab = 'flex flex-col gap-1 text-[0.8125rem] font-semibold';
  return (
    <Card title="New Product/Goods" sub={SU ? 'Record what a supplier delivered, including products new to the system. Everything goes into stock straight away.' : 'Record what a supplier delivered. Goods go into stock straight away; new products wait for the Admin’s approval before they can be sold.'}>
      {/* The three steps, in order; tap one to go straight to it. */}
      <nav aria-label="Steps" className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-canvas">
        {[['gi-delivery', 'Delivery'], ['gi-add', 'Add items'], ['gi-check', `Receive${lines.length ? ` (${lines.length})` : ''}`]].map(([id, l], i) => (
          <button key={id} type="button" onClick={() => jump(id)} className="min-h-11 px-1 rounded-xl border-0 text-[0.8125rem] font-semibold hover:bg-white">{i + 1}. {l}</button>
        ))}
      </nav>

      <Step id="gi-delivery" n={1} title="Delivery details" hint="Who brought it, their paperwork and where it goes.">
        <div className="grid sm:grid-cols-2 gap-3 items-start">
          <label className={lab}>Supplier
            <select value={sup} onChange={(e) => { setSup(e.target.value); setLines((L) => L.filter((l) => l.fresh)); /* typed-in new products are kept */ }} className="field py-2.5 font-normal">{sups.map((x) => <option key={x.name} value={x.name}>{x.name}</option>)}</select>
            <span className="text-xs font-normal text-muted">{s?.terms} · usually delivers in {s?.lead} days</span>
          </label>
          <label className={lab}>Supplier invoice or waybill number<input value={ref} onChange={(e) => setRef(e.target.value)} placeholder="e.g. GG-INV-88214" className="field py-2.5 font-normal" /></label>
        </div>
        {/* Where the goods go. A wrong choice puts stock in the wrong place, so it is a highlighted panel with every place
            shown as a large button (on phones too, not a drop-down) and the chosen one named in the heading. */}
        <div role="group" aria-labelledby="into-h" className="flex flex-col gap-3 rounded-2xl border-2 border-brand bg-brand-50 p-4">
          <h4 id="into-h" className="m-0 flex items-center gap-2 flex-wrap text-base font-bold text-brand"><Icon name="pin" size={20} />Received into<span aria-live="polite" className="ml-auto rounded-full bg-brand text-white text-sm px-3.5 py-1">{brName(to)}</span></h4>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[['wh', 'Warehouse'], ...BRS.map((b) => [b.id, b.name])].map(([k, l]) => (
              <button key={k} type="button" aria-pressed={to === k} onClick={() => setTo(k)} className={cx('min-h-12 px-3 rounded-xl border-0 text-sm font-semibold', to === k ? 'bg-brand text-white' : 'bg-white text-black hover:bg-brand-100')}>{to === k ? '✓ ' : ''}{l}</button>
            ))}
          </div>
        </div>
      </Step>

      <Step id="gi-add" n={2} title="Add what arrived" hint="Scan or type a name. For a product new to the system, add its prices underneath.">
        {/* Receive by scanning (productscan.md §4.2) or by searching the name. */}
        <div className="rounded-2xl bg-canvas p-4">
          <ScanPick P={live} search text={find} onText={(v) => { setFind(v); setNpInfo(''); setNew({}); }} label="Scan what arrived (item or carton)" onUnknown={unknownCode} onPick={(p, k, how) => (how === 'scan' ? scanned(p, k) : add(p))} />
        </div>

        {/* A product that is not in the system yet, added to the same delivery. */}
        <div role="group" aria-labelledby="np-h" id="np" className="flex flex-col gap-3 rounded-2xl border border-line p-4">
          <div><h4 id="np-h" className="m-0 text-[0.9375rem] font-bold">New product</h4><span className="text-xs text-muted">Not in the system yet? Scan its barcode if it has one, then type its name in the box above and fill in these.</span></div>
          {/* The name comes from the box above, so show what will be saved. */}
          <span className="text-sm">Name: {find.trim() && !/^\d{6,}$/.test(find.trim()) ? <b>{find.trim()}</b> : <span className="text-muted">type it in the box above</span>}</span>
          {np.barcode && <span className="text-xs">Barcode <b>{np.barcode}</b> · <button type="button" onClick={() => { setNew({ barcode: '' }); setNpInfo(''); }} className="underline">remove</button></span>}
          {npInfo && <span role="status" className="text-xs font-semibold">{npInfo}</span>}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <label className={lab}>Cost each (GHS)<input inputMode="decimal" value={np.cost} onChange={(e) => setNew({ cost: digits(e.target.value) })} placeholder="0.00" className="field py-2.5 font-normal" /></label>
            <label className={lab}>Shelf price (GHS)<input inputMode="decimal" value={np.price} onChange={(e) => setNew({ price: digits(e.target.value) })} placeholder="0.00" className="field py-2.5 font-normal" /></label>
            <label className={lab}>How many arrived<input inputMode="numeric" value={np.qty} onChange={(e) => setNew({ qty: e.target.value.replace(/\D/g, '') })} placeholder="0" className="field py-2.5 font-normal" /></label>
          </div>
          {npC > 0 && npP > 0 && <span className={cx('text-xs', npP <= npC ? 'text-danger' : 'text-ok')}>{npP <= npC ? 'The shelf price is not above the cost.' : `Profit ${ghs(npP - npC)} each · ${(((npP - npC) / npP) * 100).toFixed(1)}% margin`}</span>}
          <label className={cx(lab, 'sm:max-w-xs')}>Category<select value={np.cat} onChange={(e) => setNew({ cat: e.target.value })} className="field py-2.5 font-normal">{cats.filter((x) => !x.archived && !x.parent).map((x) => <option key={x.name}>{x.name}</option>)}</select></label>
          {np.err && <span role="alert" className="text-sm text-danger">{np.err}</span>}
          <div className="flex gap-2 flex-wrap"><button type="button" onClick={addNew} className="btn-dark">Add to this delivery</button><button type="button" onClick={() => { setNp({ ...NP0, cat: np.cat }); setNpInfo(''); setFind(''); setErr(''); }} className="btn-ghost">Clear new product</button></div>
        </div>
      </Step>

      <Step id="gi-check" n={3} title="Check and receive" hint="Correct any price or count, then receive into stock.">
        {!lines.length && <div className="rounded-2xl border-2 border-dashed border-line p-5 text-center text-sm text-muted">Nothing in this delivery yet. <button type="button" onClick={() => jump('gi-add')} className="underline font-semibold text-brand">Add what arrived</button></div>}
        {lines.map((l, i) => {
          const p = l.fresh ? undefined : P.find((x) => x.name === l.name);
          const showCost = SU || !!l.fresh;
          const locked = !SU && !l.fresh; // only the Admin changes the shelf price of a product already in the system
          return (
            <article key={l.name} aria-label={l.name} className="gi-line flex flex-col gap-3 p-4 rounded-2xl bg-canvas">
              <div className="flex items-start gap-2">
                <div className="flex-1 min-w-0"><span className="block text-xs text-muted">Product name</span><b className="text-[0.9375rem]">{l.name}</b>{l.fresh && <span className="block text-xs text-brand font-semibold">New product · {l.fresh.cat} · {l.fresh.barcode ? `barcode ${l.fresh.barcode}` : 'a shop barcode will be created'}</span>}</div>
                <button type="button" aria-label={`Remove ${l.name}`} onClick={() => setLines(lines.filter((_, j) => j !== i))} className="w-10 h-10 -mt-1 -mr-1 flex-none rounded-full bg-white text-danger text-xl">×</button>
              </div>
              <div className={cx('grid grid-cols-2 gap-3 items-end', showCost && 'sm:grid-cols-3')}>
                {showCost && <label className={lab}>Cost each (GHS)<input inputMode="decimal" value={l.cost} onChange={(e) => setLine(i, { cost: digits(e.target.value) })} className="field py-2 font-normal" /></label>}
                <label className={lab}>Shelf price (GHS)<input inputMode="decimal" value={l.price} readOnly={locked} onChange={(e) => setLine(i, { price: digits(e.target.value) })} className={cx('field py-2 font-normal', locked && '!bg-transparent text-muted')} /></label>
                <div className={cx(lab, showCost && 'col-span-2 sm:col-span-1')}>
                  <label htmlFor={`qty-${i}`}>How many arrived</label>
                  <div className="flex items-center rounded-full border border-[#cccccc] bg-white">
                    <button type="button" aria-label={`One less ${l.name}`} onClick={() => bump(i, -1)} className="w-11 h-10 flex-none border-0 rounded-full text-xl">−</button>
                    <input id={`qty-${i}`} inputMode="decimal" value={l.qty} onChange={(e) => setLine(i, { qty: digits(e.target.value) })} className="flex-1 min-w-0 w-full h-10 border-0 bg-transparent text-center text-[15px] font-semibold outline-none" />
                    <button type="button" aria-label={`One more ${l.name}`} onClick={() => bump(i, 1)} className="w-11 h-10 flex-none border-0 rounded-full text-xl">+</button>
                  </div>
                </div>
              </div>
              {SU && <div className="flex justify-between gap-2 flex-wrap text-sm">{p ? <span className={cx('text-xs', num(l.cost) > p.cost ? 'text-danger' : 'text-muted')}>Agreed cost {ghs(p.cost)}</span> : <span />}<b>{ghs(num(l.qty) * num(l.cost))}</b></div>}
            </article>
          );
        })}
        {!SU && <span className="text-xs text-muted">Costs of products already in the system, and changes to their shelf price, are for the Admin only.</span>}
        <label className={lab}>Note (optional)<textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Short delivery, driver name, anything worth recording" className="p-3 rounded-2xl border border-line font-normal text-sm" /></label>
        <button type="button" onClick={clearAll} className="w-fit text-xs font-semibold underline text-muted">Clear this delivery</button>
      </Step>

      {/* Stays at the bottom of the screen while the form is in view: what is on the delivery, where it is going and the
          button that saves it. Errors appear here, beside the button that was pressed. */}
      <div className="gi-foot sticky bottom-0 z-20 -mx-5 sm:-mx-6 -mb-5 sm:-mb-6 px-5 sm:px-6 py-3 rounded-b-4xl bg-white border-t border-line shadow-[0_-8px_18px_rgba(0,0,0,0.08)] flex flex-col gap-2">
        {err && <span role="alert" className="text-sm text-danger">{err}</span>}
        <div className="flex items-center gap-3 flex-wrap">
          <p className="m-0 flex-1 min-w-[8rem]"><b className="block text-sm">{lines.length ? `${lines.length} ${lines.length === 1 ? 'item' : 'items'} · ${units} ${units === 1 ? 'unit' : 'units'}` : 'Nothing added yet'}</b><span className="text-xs text-muted">Into {brName(to)}{SU && lines.length ? ` · delivery value ${ghs(total)}` : ''}</span></p>
          <button type="button" onClick={() => void receive()} disabled={busy} className="btn-primary disabled:opacity-50">{busy ? 'Saving…' : 'Receive into stock'}</button>
        </div>
      </div>
    </Card>
  );
}

/** One numbered step of the New Product/Goods form. Inputs: id (for jumping to it), number, title, hint and fields. */
function Step({ id, n, title, hint, children }: { id: string; n: number; title: string; hint: string; children: ReactNode }) {
  return (
    // The scroll margin keeps the step's heading clear of the teal bar and any warning stuck to the top.
    <section id={id} aria-labelledby={`${id}-h`} className="flex flex-col gap-4 border-t border-line pt-5" style={{ scrollMarginTop: 'calc(var(--banner-h, 0px) + 5rem)' }}>
      <div className="flex items-start gap-3">
        <span aria-hidden className="w-8 h-8 flex-none rounded-full bg-brand text-white text-sm font-bold flex items-center justify-center">{n}</span>
        <div className="min-w-0"><h3 id={`${id}-h`} className="m-0 text-base font-bold leading-8">{title}</h3><p className="m-0 text-[0.8125rem] text-muted">{hint}</p></div>
      </div>
      {children}
    </section>
  );
}

function DamageOut({ P, me, onSave, n }: { P: Product[]; me: string; onSave: (d: Damage, report: boolean) => void; n: number }) {
  const items = P.filter((p) => p.status === 'live' && p.track !== 'digital');
  const [f, setF] = useState({ name: items[0]?.name ?? '', qty: '', loc: 'osu', src: 'storage' as Damage['src'], cause: CAUSE[0][0], note: '', photo: '', err: '' });
  const prod = P.find((p) => p.name === f.name);
  const liable = CAUSE.find((c) => c[0] === f.cause)?.[1] ?? 'us';
  const save = (report: boolean) => { const q = parseInt(f.qty, 10) || 0; if (!q) return setF({ ...f, err: 'Enter how many.' }); if (prod && q > prod.stock[f.loc as 'osu']) return setF({ ...f, err: `${brName(f.loc)} only has ${prod.stock[f.loc as 'osu']}.` }); if (f.note.trim().length < 4) return setF({ ...f, err: 'Say what happened in one line.' }); onSave({ id: 'DM-0' + (45 + n), name: f.name, qty: q, src: f.src, loc: f.loc, note: f.note, cause: f.cause, liable, supplier: prod?.supplier ?? '', value: (prod?.cost ?? 0) * q, status: report && liable !== 'us' ? 'at_supplier' : 'reported', at: now(), log: [{ t: `Recorded by ${me}${f.photo ? ' · photo attached' : ''} · ${now()}` }] }, report && liable !== 'us'); setF({ ...f, qty: '', note: '', photo: '', err: '' }); };
  return (
    <Card title="Record a damage" sub="Record it, and report it to the supplier where they should answer for it.">
      <ScanPick P={items} onPick={(p, n) => setF({ ...f, name: p.name, qty: String(n), err: '' })} />
      <label className="text-[0.8125rem] font-semibold flex flex-col gap-1">Which item<select value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className="field py-2.5 font-normal">{items.map((p) => <option key={p.id}>{p.name}</option>)}</select></label>
      <span className="text-xs text-muted">Supplied by {prod?.supplier}</span>
      <label className="text-[0.8125rem] font-semibold flex flex-col gap-1">How many<input inputMode="numeric" value={f.qty} onChange={(e) => setF({ ...f, qty: e.target.value, err: '' })} placeholder="0" className="field py-2.5 font-normal w-32" /></label>
      <div className="flex items-center gap-2 flex-wrap"><span className="text-[0.8125rem] font-semibold">Where it happened</span><Pills small opts={BRS.map((b) => [b.id, b.name] as [string, string])} value={f.loc} onChange={(v) => setF({ ...f, loc: v })} /></div>
      <div className="flex items-center gap-2 flex-wrap"><span className="text-[0.8125rem] font-semibold">How it came to light</span><Pills small opts={[['storage', 'Found in storage'], ['customer', 'Customer brought it back'], ['transit', 'Arrived damaged']]} value={f.src} onChange={(v) => setF({ ...f, src: v })} /></div>
      <div className="flex items-center gap-2 flex-wrap"><span className="text-[0.8125rem] font-semibold">What caused it</span><Pills small opts={CAUSE.map((c) => [c[0], c[0]] as [string, string])} value={f.cause} onChange={(v) => setF({ ...f, cause: v })} /><span className="text-xs text-muted">{liable === 'supplier' ? 'The supplier should answer for this' : liable === 'transport' ? 'Transport is responsible' : 'Our loss'}</span></div>
      <label className="text-[0.8125rem] font-semibold flex flex-col gap-1">What happened<textarea rows={2} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value, err: '' })} placeholder="One line. The supplier reads this on the claim." className="p-3 rounded-2xl border border-line font-normal text-sm" /></label>
      <label className="text-[0.8125rem] font-semibold flex flex-col gap-1">Attach a photo<input type="file" accept="image/*" capture="environment" onChange={(e) => setF({ ...f, photo: e.target.files?.[0]?.name ?? '' })} className="text-sm font-normal" /></label>
      {f.photo && <span className="text-xs text-ok">Attached: {f.photo}</span>}
      {f.err && <span role="alert" className="text-sm text-danger">{f.err}</span>}
      <div className="flex gap-2 flex-wrap"><button onClick={() => save(false)} className="btn-ghost">Record it only</button><button onClick={() => save(true)} className="btn-primary">Record and report to the supplier</button><button onClick={() => setF({ ...f, qty: '', note: '', photo: '', err: '' })} className="btn-ghost">Clear</button></div>
    </Card>
  );
}

function NewClaim({ sups, D, P, onSave }: { sups: Sup[]; D: Damage[]; P: Product[]; onSave: (c: Omit<SClaim, 'id' | 'log'>) => void }) {
  const [on, setOn] = useState<'damage' | 'product'>('product');
  const [dmg, setDmg] = useState(D[0]?.id ?? '');
  const [f, setF] = useState({ sup: sups[0]?.name ?? '', prod: '', prodTxt: '', cause: 'Short delivery', want: 'Replacement', qty: '1', amt: '', ref: '', note: '', err: '' });
  const d = D.find((x) => x.id === dmg);
  const prods = P.filter((p) => p.supplier === f.sup);
  return (
    <Card title="Raise a supplier claim" sub="Claim on a damaged item you already recorded, or on any product from a supplier (short delivery, faulty, expired, wrong item, overcharged).">
      <Pills small opts={[['damage', 'A damaged item I recorded'], ['product', 'A product from a supplier']]} value={on} onChange={setOn} />
      {on === 'damage' ? (D.length ? <Pills small opts={D.map((x) => [x.id, `${x.qty} × ${x.name} · ${x.supplier}`] as [string, string])} value={dmg} onChange={setDmg} /> : <span className="text-sm text-muted">No unclaimed damages. Record one under Damages out, or claim on a product instead.</span>) : (
        <>
          <div className="flex flex-col gap-1.5"><span className="text-[0.8125rem] font-semibold">Supplier</span><Pills small opts={sups.map((x) => [x.name, x.name] as [string, string])} value={f.sup} onChange={(v) => setF({ ...f, sup: v, prod: '' })} /></div>
          <div className="flex flex-col gap-1.5"><span className="text-[0.8125rem] font-semibold">Product</span><Pills small opts={prods.map((p) => [p.name, p.name] as [string, string])} value={f.prod} onChange={(v) => setF({ ...f, prod: v })} /><label className="text-xs font-semibold flex flex-col gap-1">Or type the product<input value={f.prodTxt} onChange={(e) => setF({ ...f, prodTxt: e.target.value })} placeholder='e.g. Standing fan 16"' className="field py-2 font-normal" /></label></div>
        </>
      )}
      <div className="flex flex-col gap-1.5"><span className="text-[0.8125rem] font-semibold">What is wrong</span><Pills small opts={['Short delivery', 'Damaged', 'Faulty', 'Expired', 'Wrong item', 'Overcharged'].map((x) => [x, x] as [string, string])} value={f.cause} onChange={(v) => setF({ ...f, cause: v })} /></div>
      <div className="flex flex-col gap-1.5"><span className="text-[0.8125rem] font-semibold">What we want back</span><Pills small opts={['Replacement', 'Credit note', 'Refund', 'Repair'].map((x) => [x, x] as [string, string])} value={f.want} onChange={(v) => setF({ ...f, want: v })} /></div>
      <div className="grid sm:grid-cols-2 gap-3">
        {([['qty', 'Quantity', ''], ['amt', 'Value claimed (GHS, optional)', '0.00'], ['ref', 'Delivery note / invoice no.', 'e.g. DN-4471'], ['note', 'Details for the supplier', 'e.g. 3 cartons crushed on arrival, photos kept']] as const).map(([k, l, ph]) => <label key={k} className="text-[0.8125rem] font-semibold flex flex-col gap-1">{l}<input value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value, err: '' })} placeholder={ph} className="field py-2.5 font-normal" /></label>)}
      </div>
      {f.err && <span role="alert" className="text-sm text-danger">{f.err}</span>}
      <button onClick={() => { const what = on === 'damage' ? (d ? `${d.qty} × ${d.name}` : '') : `${f.qty} × ${f.prod || f.prodTxt}`; if (!what || what.endsWith('× ')) return setF({ ...f, err: 'Pick what the claim is for.' }); onSave({ supplier: on === 'damage' && d ? d.supplier : f.sup, what, cause: f.cause, want: f.want, qty: parseInt(f.qty, 10) || 1, amt: parseFloat(f.amt) || (d?.value ?? 0), ref: on === 'damage' && d ? d.id : f.ref, note: f.note, status: 'open', at: now(), ts: Date.now() }); setF({ ...f, prod: '', prodTxt: '', amt: '', ref: '', note: '' }); }} className="btn-primary w-fit">Raise claim and email the supplier</button>
    </Card>
  );
}

function Book({ sups, G, C, D }: { sups: Sup[]; G: GI[]; C: SClaim[]; D: Damage[] }) {
  const [sel, setSel] = useState(sups[0]?.name ?? '');
  const s = sups.find((x) => x.name === sel);
  const gi = G.filter((g) => g.sup === sel);
  const items = Object.entries(gi.flatMap((g) => g.lines).reduce<Record<string, { q: number; c: number; t: number }>>((a, l) => { a[l.name] = a[l.name] || { q: 0, c: l.cost, t: 0 }; a[l.name].q += l.qty; a[l.name].t++; return a; }, {}));
  return (
    <div className="grid gap-6 xl:grid-cols-[360px_1fr] items-start">
      <Card title="Supplier details" sub={`${sups.length} suppliers on file`}>{sups.map((x) => <button key={x.name} onClick={() => setSel(x.name)} aria-pressed={sel === x.name} className={cx('text-left p-3 rounded-2xl text-sm', sel === x.name ? 'bg-brand-50 ring-2 ring-brand' : 'hover:bg-canvas')}><b>{x.name}</b> <span className={cx('pill ml-1', x.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800')}>{x.status === 'active' ? 'Active' : 'On hold'}</span><br /><span className="text-xs text-muted">{x.phone} · {x.lead} days lead time · {G.filter((g) => g.sup === x.name).length} deliveries</span></button>)}</Card>
      {s && <Card title={s.name}>
        {[['Address', s.addr], ['Email', s.email], ['TIN', s.tin], ['Terms on damages', s.terms], ['Payment', `${s.pay} · ${s.lead} days lead time`], ['Record with us', `${gi.length} deliveries worth ${ghs(gi.reduce((a, g) => a + g.lines.reduce((x, l) => x + l.qty * l.cost, 0), 0))} · ${C.filter((c) => c.supplier === sel).length} claims · ${D.filter((d) => d.supplier === sel).length} damages`]].map(([k, v]) => <div key={k} className="text-sm"><span className="text-muted">{k} · </span>{v}</div>)}
        <span className="text-xs text-muted">{s.addedBy}</span>
        <span className="text-[0.8125rem] font-semibold">Everything they have supplied</span>
        <T head={['Item', 'Received', 'Cost', 'Deliveries', 'Value']} rows={items.map(([n, v]) => [n, String(v.q), ghs(v.c), String(v.t), ghs(v.q * v.c)])} />
        <span className="text-[0.8125rem] font-semibold">Every delivery</span>
        <T head={['Ref', 'Invoice', 'Into', 'When', 'Value']} rows={gi.map((g) => [g.id, g.ref || '—', brName(g.to), g.at, ghs(g.lines.reduce((x, l) => x + l.qty * l.cost, 0))])} />
      </Card>}
    </div>
  );
}

function Manage({ sups, setSups, me }: { sups: Sup[]; setSups: (f: (s: Sup[]) => Sup[]) => void; me: string }) {
  return (
    <div className="grid gap-6 lg:grid-cols-2 items-start">
      {/* Shared form (SupplierForm.tsx): the same one used in Damages & suppliers. */}
      <Card title="Add a supplier"><AddSupplierForm sups={sups} setSups={setSups} me={me} /></Card>
      <Card title="Suppliers on file">{sups.map((s) => <div key={s.name} className="flex items-center gap-2 text-sm"><span className="flex-1"><b>{s.name}</b><br /><span className="text-xs text-muted">{s.contact}</span></span><button onClick={() => setSups((x) => x.map((y) => (y.name === s.name ? { ...y, status: y.status === 'active' ? 'hold' : 'active' } : y)))} className={cx('text-xs font-semibold px-3 py-1.5 rounded-full border', s.status === 'hold' ? 'border-ok text-ok' : 'border-danger text-danger')}>{s.status === 'active' ? 'Put on hold' : 'Release'}</button></div>)}<span className="text-xs text-muted">A supplier on hold cannot deliver until the Admin releases them.</span></Card>
    </div>
  );
}
