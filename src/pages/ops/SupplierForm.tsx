// "Add a supplier" form, shared by Suppliers → Manage suppliers (pages/ops/Suppliers.tsx) and
// Damages & suppliers → Suppliers (pages/catalogue/Damages.tsx). Both write to the same supplier book
// (data/suppliers.ts), so a supplier added in one place appears in the other.
import { useState } from 'react';
import { now } from '../../data/catalogue';
import type { Sup } from '../../data/suppliers';

const BLANK = { name: '', contact: '', phone: '', whatsapp: '', email: '', addr: '', tin: '', terms: 'Credit note within 14 days', lead: '7', pay: 'Cash on delivery' };

/** Form fields in order: [key, label, input type, hint]. */
const FIELDS: [keyof typeof BLANK, string, string, string?][] = [
  ['name', 'Supplier name', 'text'], ['contact', 'Contact person', 'text'], ['phone', 'Phone', 'tel'],
  ['whatsapp', 'WhatsApp number', 'tel', 'Leave empty if it is the same as the phone'], ['email', 'Email', 'email', 'Damage claims are sent here'],
  ['addr', 'Address', 'text'], ['tin', 'TIN', 'text'], ['terms', 'Terms on damages', 'text'], ['lead', 'Lead time (days)', 'number'], ['pay', 'Payment terms', 'text'],
];

/**
 * AddSupplierForm.
 * Inputs: sups → the current supplier book (to stop duplicates); setSups → updater for it; me → name of the person
 *         adding (recorded on the supplier); onAdded → optional callback with the new supplier's name.
 * Output: the form fields and an "Add supplier" button. Checks: a name is required and must not already be on file;
 *         an email, if given, must look like an email address.
 */
export default function AddSupplierForm({ sups, setSups, me, onAdded }: { sups: Sup[]; setSups: (f: (s: Sup[]) => Sup[]) => void; me: string; onAdded?: (name: string) => void }) {
  const [f, setF] = useState(BLANK);
  const [err, setErr] = useState('');
  const add = () => {
    const name = f.name.trim();
    if (name.length < 2) return setErr('Enter the supplier name.');
    if (sups.some((s) => s.name.toLowerCase() === name.toLowerCase())) return setErr('That supplier is already on file.');
    if (f.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) return setErr('Enter a valid email address, or leave it empty.');
    setSups((x) => [...x, { name, contact: `${f.contact.trim()} · ${f.phone.trim()}`, phone: f.phone.trim(), whatsapp: f.whatsapp.trim() || undefined, email: f.email.trim(), addr: f.addr.trim(), tin: f.tin.trim(), terms: f.terms.trim(), lead: parseInt(f.lead, 10) || 7, pay: f.pay.trim(), status: 'active', addedBy: `Added by ${me} · ${now()}` }]);
    setF(BLANK); setErr('');
    onAdded?.(name);
  };
  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        {FIELDS.map(([k, l, type, hint]) => (
          <label key={k} className="text-[0.8125rem] font-semibold flex flex-col gap-1">{l}
            <input type={type} value={f[k]} onChange={(e) => { setF({ ...f, [k]: e.target.value }); setErr(''); }} className="field py-2 font-normal" />
            {hint && <span className="text-xs font-normal text-muted">{hint}</span>}
          </label>
        ))}
      </div>
      {err && <span role="alert" className="text-sm text-danger">{err}</span>}
      <button onClick={add} className="btn-primary w-fit">Add supplier</button>
    </div>
  );
}
