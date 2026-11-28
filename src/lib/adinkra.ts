// Adinkra symbol pattern, shared by the online store footer (store/Shell.tsx) and the background of every POS portal
// (back office: components/AppLayout.tsx, till: pages/POS.tsx, rider: pages/Rider.tsx).
//
// A repeating tile of Ghanaian Adinkra symbols drawn as thin outlines. Symbols (left to right, top row then bottom):
// Adinkrahene (chief of the symbols, leadership), Sankofa (learn from the past), Nsoromma (child of the heavens,
// guardianship), Nkyinkyim (life's twists, adaptability), Eban (fence, safety and security) and Mpatapo (knot of
// reconciliation, split across the tile edges so it joins up when the tile repeats).
// It is an inline SVG data URI: no extra download, and sharp on any screen.

/** Size the tile is drawn at (CSS background-size): about 86px per symbol. */
export const ADINKRA_SIZE = '540px 360px';

/**
 * adinkraBg: a CSS background-image value for the Adinkra tile.
 * Inputs: color -> stroke colour of the symbols (gold on the dark store footer, teal on the light portals);
 *         opacity -> strength of the lines (0–1). Baking the transparency into the image means it can be used as a plain
 *         CSS background (see PORTAL_BG) with no extra overlay element.
 * Output: a `url("data:image/svg+xml,...")` string.
 */
export function adinkraBg(color: string, opacity = 1): string {
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200" viewBox="0 0 300 200" fill="none" stroke="${color}" stroke-opacity="${opacity}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"> <g transform="translate(26 26)"><circle cx="24" cy="24" r="22"/><circle cx="24" cy="24" r="14.5"/><circle cx="24" cy="24" r="7"/></g> <g transform="translate(126 26)"><path d="M24 44C9 33 4 22 9 13c5-8 13-6 15 1 2-7 10-9 15-1 5 9 0 20-15 31Z"/><path d="M24 14c-1 7-8 9-10 5-1-3 2-5 4-3"/><path d="M24 14c1 7 8 9 10 5 1-3-2-5-4-3"/><path d="M17 36c-3 2-6 1-6-2M31 36c3 2 6 1 6-2"/></g> <g transform="translate(226 26)"><circle cx="24" cy="24" r="22"/><path d="M24 7l4 11 11-4-4 10 11 0-11 4 4 10-11-4-4 11-4-11-11 4 4-10-11 0 11-4-4-10 11 4Z"/></g> <g transform="translate(76 126)"><path d="M14 2l20 9-20 9 20 9-20 9 20 8"/></g> <g transform="translate(176 126)"><rect x="3" y="3" width="42" height="42" rx="2"/><rect x="14" y="14" width="20" height="20"/><path d="M3 3l11 11M45 3L34 14M3 45l11-11M45 45L34 34"/></g> <g transform="translate(-24 126)"><path d="M24 4l20 20-20 20L4 24Z"/><circle cx="24" cy="4" r="4"/><circle cx="44" cy="24" r="4"/><circle cx="24" cy="44" r="4"/><circle cx="4" cy="24" r="4"/></g> <g transform="translate(276 126)"><path d="M24 4l20 20-20 20L4 24Z"/><circle cx="24" cy="4" r="4"/><circle cx="44" cy="24" r="4"/><circle cx="24" cy="44" r="4"/><circle cx="4" cy="24" r="4"/></g> </svg>`)}")`;
}

/**
 * PORTAL_BG: the light page background of the POS portals: canvas grey with faint teal Adinkra symbols.
 * Spread it into a style prop: style={PORTAL_BG}.
 */
export const PORTAL_BG = { backgroundColor: '#f2f4f5', backgroundImage: adinkraBg('#0b5c5c', 0.07), backgroundSize: ADINKRA_SIZE, backgroundPosition: 'center top' } as const;
