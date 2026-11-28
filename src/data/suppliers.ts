// Supplier book, shared by Suppliers (pages/ops/Suppliers.tsx) and Damages & suppliers
// (pages/catalogue/Damages.tsx), so a supplier added in either place shows in both. Stored in this browser under
// SUP_KEY. The starting list is built from the catalogue's SUPPLIERS with sample contact details.
import { SUPPLIERS } from './catalogue';

/**
 * One supplier. contact = "Person · phone" (as shown in lists); whatsapp = WhatsApp number when it differs from
 * phone (optional; claims sent by WhatsApp use whatsapp, else phone); status 'hold' = no new orders.
 */
export type Sup = { name: string; contact: string; terms: string; lead: number; phone: string; email: string; addr: string; tin: string; pay: string; status: 'active' | 'hold'; addedBy: string; whatsapp?: string };

/** Storage key for the supplier book. */
export const SUP_KEY = 'ecompos.suppliers2';

/** Starting supplier book (sample addresses, TINs and payment terms). */
export const SUPS0: Sup[] = SUPPLIERS.map((s, i) => ({ ...s, phone: s.contact.split(' · ')[1], email: `orders@${s.name.toLowerCase().replace(/[^a-z]+/g, '')}.com.gh`, addr: ['Tema Industrial Area', 'Spintex Road, Accra', 'Kaneshie, Accra', 'Kumasi Ahinsan', 'Tema Harbour', 'North Industrial Area', 'Tema Free Zone', 'Ring Road Central'][i], tin: 'C00' + (10000000 + i * 734421), pay: i % 2 ? '30 days credit' : 'Cash on delivery', status: 'active', addedBy: 'Added by Ebenezer Mensah · Jan 2026' }));

/**
 * ghPhone: a phone number in international digits for WhatsApp links, e.g. "024 300 1180" → "233243001180".
 * Numbers already starting with the country code are kept; a leading 0 is replaced by Ghana's 233.
 */
export const ghPhone = (n: string) => { const d = String(n || '').replace(/\D/g, ''); return d.startsWith('233') ? d : d.startsWith('0') ? '233' + d.slice(1) : d; };
