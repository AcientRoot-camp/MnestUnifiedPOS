// The back-office page frame: side menu, system banners, the black logo bar (phones and tablets) and the teal top bar.
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Link } from 'react-router-dom';
import Sidebar from './Sidebar';
import SystemOverlays from './SystemOverlays';
import { AccountBar, SearchBar } from './TopBar';
import Icon from './Icon';
import BackButton from './BackButton';
import { PORTAL_BG } from '../lib/adinkra';

/**
 * useBannerHeight: keeps the CSS variable --banner-h on the content column equal to the height of the system warnings
 * stuck to the top of the screen (SystemOverlays, marked data-top-banner; 0 when there are none).
 * Input: the column. The teal bar and its menus use the variable so they never sit underneath a warning.
 */
function useBannerHeight(column: RefObject<HTMLDivElement>) {
  useEffect(() => {
    const el = column.current;
    if (!el) return;
    const measure = () => {
      let h = 0;
      // The warnings all stick at the very top, over one another, so the tallest one is what has to be cleared.
      el.querySelectorAll<HTMLElement>(':scope > [data-top-banner]').forEach((b) => { h = Math.max(h, b.offsetHeight); size.observe(b); });
      el.style.setProperty('--banner-h', `${h}px`);
    };
    const size = new ResizeObserver(measure); // a warning wraps differently when the screen turns
    const added = new MutationObserver(measure); // a warning appears or is dismissed
    added.observe(el, { childList: true });
    measure();
    return () => { added.disconnect(); size.disconnect(); };
  }, [column]);
}

/**
 * AppLayout: the frame of every back-office page (side menu, system banners, top bar, page content).
 * Inputs: children (the page) and bare (no padding and no teal bar). Output: the framed page.
 * Phones and upright tablets (below the "nav" width): a black bar with the MNEST logo in the middle, then the teal bar
 * with Back on the left and search, notifications, profile and the three-line menu button on the right. The teal bar
 * stays on screen while scrolling (below any Zero Trust warning); the logo bar scrolls away. Wider screens: the side
 * menu is always there and only the teal bar shows.
 */
export default function AppLayout({ children, bare }: { children: ReactNode; bare?: boolean }) {
  const [mob, setMob] = useState(false);
  const column = useRef<HTMLDivElement>(null);
  useBannerHeight(column);
  return (
    <div className="flex min-h-screen bg-canvas">
      <Sidebar mobileOpen={mob} onClose={() => setMob(false)} />
      {/* Content column: Adinkra symbol background on every back-office page (lib/adinkra PORTAL_BG). */}
      <div ref={column} className="flex-1 min-w-0 flex flex-col" style={PORTAL_BG}>
        <SystemOverlays />
        {/* Phones and tablets: black bar holding only the MNEST logo, centred. It sits on a white tile because the
            logo's navy lettering would not read on black. */}
        <div className="nav:hidden h-14 flex-none flex items-center justify-center bg-black">
          <Link to="/" aria-label="MNest UnifiedPOS · go to Home" className="rounded-xl bg-white px-2.5 py-0.5">
            <img src="/assets/mnest-logo-tight.svg" alt="" className="block h-11 w-auto" />
          </Link>
        </div>
        <main className={bare ? 'flex-1 min-w-0' : 'flex-1 min-w-0 px-4 sm:px-8 pt-4 sm:pt-7 pb-12 flex flex-col gap-5 sm:gap-6'}>
          {!bare && (
            <div className="on-teal sticky top-[var(--banner-h,0px)] z-30 nav:relative nav:top-auto nav:z-auto -mx-4 sm:-mx-8 nav:ml-[-1.75rem] -mt-4 sm:-mt-7 px-4 sm:px-8 nav:pl-5 py-2.5 bg-brand flex items-center justify-between gap-3">
              {/* Teal top bar on every back-office page. It reaches the right edge of the screen; next to the side menu
                  (nav width and up) it stops just 4px short of the menu, with square corners, so it reads as its own
                  bar. Below that width there is no side menu, so it runs edge to edge and sticks to the top (under any
                  Zero Trust warning), keeping the menu button in reach.
                  Left: Back. Right: search (a white icon that opens into a field growing to the left), then branch,
                  notifications and profile, which have no background so they blend into the teal; below the nav width
                  the three-line menu button comes last. */}
              <div className="flex items-center"><BackButton /></div>
              <div className="flex items-center justify-end gap-1 min-w-0">
                <SearchBar />
                <AccountBar />
                <button onClick={() => setMob(true)} aria-label="Open menu" aria-expanded={mob} className="nav:hidden w-11 h-11 flex-none rounded-full text-white flex items-center justify-center hover:bg-white/10 transition-colors">
                  <Icon name="menu" size={22} />
                </button>
              </div>
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
