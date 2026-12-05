// Adinkra symbol patterns. There are two:
//   • the online store footer (store/Shell.tsx): thin outlines, drawn by adinkraBg below;
//   • the background of every POS portal (back office: components/AppLayout.tsx, till: pages/POS.tsx, rider:
//     pages/Rider.tsx): PORTAL_BG, with Gye Nyame, Sankofa, Dwennimmen, Bese Saka, Nyame Dua and Duafe
//     (shapes in lib/adinkraSymbols.ts).
//
// Store footer tile (left to right, top row then bottom): Adinkrahene (chief of the symbols, leadership), Sankofa
// (learn from the past), Nsoromma (child of the heavens, guardianship), Nkyinkyim (life's twists, adaptability), Eban
// (fence, safety and security) and Mpatapo (knot of reconciliation, split across the tile edges so it joins up when the
// tile repeats).
// Both tiles are inline SVG data URIs: no extra download, and sharp on any screen.
import { POS_ADINKRA } from './adinkraSymbols';

/** Size both tiles are drawn at (CSS background-size): about 90px per symbol. */
export const ADINKRA_SIZE = '540px 360px';

/**
 * adinkraBg: a CSS background-image value for the store footer's Adinkra tile.
 * Inputs: color -> stroke colour of the symbols (gold on the dark store footer);
 *         opacity -> strength of the lines (0–1). Baking the transparency into the image means it can be used as a plain
 *         CSS background with no extra overlay element.
 * Output: a `url("data:image/svg+xml,...")` string.
 */
export function adinkraBg(color: string, opacity = 1): string {
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200" viewBox="0 0 300 200" fill="none" stroke="${color}" stroke-opacity="${opacity}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"> <g transform="translate(26 26)"><circle cx="24" cy="24" r="22"/><circle cx="24" cy="24" r="14.5"/><circle cx="24" cy="24" r="7"/></g> <g transform="translate(126 26)"><path d="M24 44C9 33 4 22 9 13c5-8 13-6 15 1 2-7 10-9 15-1 5 9 0 20-15 31Z"/><path d="M24 14c-1 7-8 9-10 5-1-3 2-5 4-3"/><path d="M24 14c1 7 8 9 10 5 1-3-2-5-4-3"/><path d="M17 36c-3 2-6 1-6-2M31 36c3 2 6 1 6-2"/></g> <g transform="translate(226 26)"><circle cx="24" cy="24" r="22"/><path d="M24 7l4 11 11-4-4 10 11 0-11 4 4 10-11-4-4 11-4-11-11 4 4-10-11 0 11-4-4-10 11 4Z"/></g> <g transform="translate(76 126)"><path d="M14 2l20 9-20 9 20 9-20 9 20 8"/></g> <g transform="translate(176 126)"><rect x="3" y="3" width="42" height="42" rx="2"/><rect x="14" y="14" width="20" height="20"/><path d="M3 3l11 11M45 3L34 14M3 45l11-11M45 45L34 34"/></g> <g transform="translate(-24 126)"><path d="M24 4l20 20-20 20L4 24Z"/><circle cx="24" cy="4" r="4"/><circle cx="44" cy="24" r="4"/><circle cx="24" cy="44" r="4"/><circle cx="4" cy="24" r="4"/></g> <g transform="translate(276 126)"><path d="M24 4l20 20-20 20L4 24Z"/><circle cx="24" cy="4" r="4"/><circle cx="44" cy="24" r="4"/><circle cx="24" cy="44" r="4"/><circle cx="4" cy="24" r="4"/></g> </svg>`)}")`;
}

/** Where each POS symbol sits in the 300×200 tile, in POS_ADINKRA order: two rows, the second shifted half a step. */
const POS_SPOTS: [number, number][][] = [
  [[50, 50]], [[150, 50]], [[250, 50]],
  // Bese Saka, Nyame Dua, then Duafe, which straddles the tile edge: drawn on both sides so it joins up on repeat.
  [[100, 150]], [[200, 150]], [[300, 150], [0, 150]],
];
/** Longest side of a POS symbol, in tile units. */
const POS_SIZE = 52;

/**
 * posAdinkraBg: a CSS background-image value for the POS tile of six filled symbols.
 * Inputs: color -> fill colour; opacity -> strength (0–1). Output: a `url("data:image/svg+xml,...")` string.
 */
function posAdinkraBg(color: string, opacity: number): string {
  const symbols = POS_ADINKRA.flatMap(({ d, box: [x, y, w, h] }, i) => {
    // Scale each shape to the same longest side and centre it on its spot, whatever size its artwork was.
    const k = POS_SIZE / Math.max(w, h);
    return POS_SPOTS[i].map(([cx, cy]) => `<path transform="translate(${(cx - (x + w / 2) * k).toFixed(2)} ${(cy - (y + h / 2) * k).toFixed(2)}) scale(${k.toFixed(5)})" d="${d}"/>`);
  }).join('');
  // The opacity is on the group as a whole, so overlapping parts of one shape never show darker.
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200" viewBox="0 0 300 200"><g fill="${color}" fill-rule="evenodd" opacity="${opacity}">${symbols}</g></svg>`)}")`;
}

/**
 * PORTAL_BG: the light page background of the POS portals: canvas grey with faint teal Adinkra symbols.
 * Spread it into a style prop: style={PORTAL_BG}. The symbols are solid shapes, so they are kept very faint to stay
 * behind the content.
 */
export const PORTAL_BG = { backgroundColor: '#f2f4f5', backgroundImage: posAdinkraBg('#0b5c5c', 0.055), backgroundSize: ADINKRA_SIZE, backgroundPosition: 'center top' } as const;
