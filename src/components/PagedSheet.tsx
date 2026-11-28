// PagedSheet: a printable table split into real pages, each with "Page X of Y" at the bottom.
//
// Why measure instead of letting the browser break pages: browsers only add page numbers through CSS @page margin
// boxes, which Safari and Firefox do not support, and they never show in the on-screen preview. So the rows are first
// laid out in a hidden copy at exactly the paper's printable width, each row's height is read, and rows are packed
// into pages that fit the printable height. Every page repeats the sheet header and the table's column headings.
//
// Text inside the sheet is sized in px (not rem) on purpose: print pins the root font at 16px (index.css), so px keeps
// the on-screen measurement identical to the printed result even when the browser's text size is changed.
// Used by the Inventory print sheets (Stock count sheet, Stock list, Reorder list).
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

/** Printable area in mm for each paper size, after the 12mm page margin set by @page on each side. */
const PAPER = { A4: { w: 210 - 24, h: 297 - 24 }, Letter: { w: 215.9 - 24, h: 279.4 - 24 } } as const;
export type Paper = keyof typeof PAPER;

const cell = 'text-left px-[6px] py-[5px] border border-[#ebebeb] align-top';

/**
 * PagedSheet component.
 * Inputs: paper → 'A4' | 'Letter'; title → sheet name for the page footer (e.g. "STOCK LIST");
 *         header → block shown at the top of every page (logo, company, sheet name, branch, date);
 *         cols → column headings; rows → one array of cells per table row; tail → optional block after the last
 *         row (e.g. signature lines), kept whole on the last page; empty → message shown when there are no rows;
 *         lead → optional block shown on page 1 INSTEAD of header (e.g. a report's full letterhead, summary and chart),
 *         with header then used as the slimmer header on pages 2+; orient → portrait or landscape;
 *         look → 'plain' grid table, or 'brand' (teal heading row, striped rows) for reports.
 * Output: the pages, shown as white sheets on screen and printed one sheet per paper page.
 */
export default function PagedSheet({ paper, title, header, cols, rows, tail, empty = 'Nothing to list.', lead, orient = 'portrait', look = 'plain' }: { paper: Paper; title: string; header: ReactNode; cols: string[]; rows: ReactNode[][]; tail?: ReactNode; empty?: string; lead?: ReactNode; orient?: 'portrait' | 'landscape'; look?: 'plain' | 'brand' }) {
  const base = PAPER[paper];
  // Landscape turns the paper: the printable width and height swap (both already exclude the 12mm margins).
  const size = orient === 'landscape' ? { w: base.h, h: base.w } : base;
  const meas = useRef<HTMLDivElement>(null);
  // pages: row indexes per page; tailPage: index of the page that carries the tail.
  const [plan, setPlan] = useState<{ pages: number[][]; tailPage: number }>({ pages: [rows.map((_, i) => i)], tailPage: 0 });

  // Measure the hidden copy and pack rows into pages. Re-runs when the paper or the rows change, and once more when
  // web fonts finish loading (their size can change row heights).
  useLayoutEffect(() => {
    const run = () => {
      const m = meas.current;
      if (!m) return;
      const q = (s: string) => m.querySelector<HTMLElement>(s);
      const pageH = q('[data-m="page"]')!.getBoundingClientRect().height;
      const headH = q('[data-m="head"]')!.getBoundingClientRect().height;
      const leadH = q('[data-m="lead"]')?.getBoundingClientRect().height ?? headH;
      const theadH = q('thead')!.getBoundingClientRect().height;
      const footH = q('[data-m="foot"]')!.getBoundingClientRect().height;
      const tailH = q('[data-m="tail"]')?.getBoundingClientRect().height || 0;
      const rowH = [...m.querySelectorAll('tbody tr')].map((r) => r.getBoundingClientRect().height);
      // A few px of slack so rounding differences between screen and printer never push a row onto an extra page.
      // Page 1 starts below the lead block (when there is one); later pages below the repeated header.
      const availFor = (n: number) => pageH - (n === 0 ? leadH : headH) - theadH - footH - 12;
      const pages: number[][] = [[]];
      let used = 0;
      rowH.forEach((h, i) => {
        if (used + h > availFor(pages.length - 1) && pages[pages.length - 1].length) { pages.push([]); used = 0; }
        pages[pages.length - 1].push(i);
        used += h;
      });
      // The tail (signatures) stays with the last rows if it fits; otherwise it gets a page of its own.
      let tailPage = pages.length - 1;
      if (tail && used + tailH > availFor(pages.length - 1)) { pages.push([]); tailPage = pages.length - 1; }
      // Only update when the split changes, so a parent re-render can never start a measure/re-render loop.
      setPlan((old) => (JSON.stringify(old) === JSON.stringify({ pages, tailPage }) ? old : { pages, tailPage }));
    };
    run();
    document.fonts?.ready.then(run).catch(() => {});
  }, [paper, orient, rows, tail, lead]);

  const brand = look === 'brand';
  const table = (idx: number[]) => (
    <table className="w-full border-collapse">
      <thead><tr className={brand ? 'bg-brand text-white' : 'bg-[#f2f4f5]'}>{cols.map((h) => <th key={h} className={brand ? 'text-left px-[6px] py-[5px] font-semibold align-top' : cell}>{h}</th>)}</tr></thead>
      <tbody>{idx.map((i) => <tr key={i} className={brand && i % 2 ? 'bg-[#f2f4f5]/60' : ''}>{rows[i].map((c, j) => <td key={j} className={brand ? 'px-[6px] py-[5px] border-b border-[#ebebeb] align-top' : cell}>{c}</td>)}</tr>)}</tbody>
    </table>
  );
  const foot = (n: number) => (
    <div data-m="foot" className="pt-[10px] flex justify-between text-[10px] text-[#5f5c5a]"><span>{title}</span><span>Page {n} of {plan.pages.length}</span></div>
  );

  return (
    <>
      {/* Hidden measuring copy: same width and type as the printed page, off screen, never printed. */}
      <div ref={meas} aria-hidden className="no-print fixed -left-[10000px] top-0 invisible text-[12px] leading-[1.45]" style={{ width: `${size.w}mm` }}>
        <div data-m="page" style={{ height: `${size.h}mm` }} />
        <div data-m="head">{header}</div>
        {lead && <div data-m="lead">{lead}</div>}
        {table(rows.map((_, i) => i))}
        {tail && <div data-m="tail">{tail}</div>}
        {foot(1)}
      </div>
      {/* The pages. On screen: white sheets at true paper size with a 12mm margin. In print (.sheet-page in
          index.css): no margin or shadow (the printer's @page margin applies), a page break after each sheet, and a
          height (--ph, just under the printable height) that keeps the page number at the bottom of the paper. */}
      <div className="flex flex-col items-center gap-4 print:block">
        {plan.pages.map((idx, p) => (
          <section key={p} aria-label={`Page ${p + 1} of ${plan.pages.length}`} className="sheet-page bg-white rounded-2xl shadow-card text-[12px] leading-[1.45] text-black flex flex-col" style={{ width: `${size.w + 24}mm`, minHeight: `${size.h + 24}mm`, padding: '12mm', ['--ph' as string]: `${size.h - 4}mm` }}>
            {p === 0 && lead ? lead : header}
            {idx.length > 0 && table(idx)}
            {/* No rows at all (e.g. nothing needs reordering): say so instead of printing a blank page. */}
            {rows.length === 0 && <p className="m-0 py-[18px] text-center text-[#5f5c5a]">{empty}</p>}
            {tail && p === plan.tailPage && tail}
            {/* mt-auto pins the page number to the bottom of the sheet on screen. */}
            <div className="mt-auto">{foot(p + 1)}</div>
          </section>
        ))}
      </div>
    </>
  );
}
