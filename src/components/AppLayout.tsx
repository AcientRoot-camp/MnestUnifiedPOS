import { useState, type ReactNode } from 'react';
import Sidebar from './Sidebar';
import SystemOverlays from './SystemOverlays';
import { AccountBar, SearchBar } from './TopBar';
import Icon from './Icon';
import { LogoMark, Wordmark } from './Logo';
import BackButton from './BackButton';
import { PORTAL_BG } from '../lib/adinkra';

export default function AppLayout({ children, bare }: { children: ReactNode; bare?: boolean }) {
  const [mob, setMob] = useState(false);
  return (
    <div className="flex min-h-screen bg-canvas">
      <Sidebar mobileOpen={mob} onClose={() => setMob(false)} />
      {/* Content column: Adinkra symbol background on every back-office page (lib/adinkra PORTAL_BG). */}
      <div className="flex-1 min-w-0 flex flex-col" style={PORTAL_BG}>
        <SystemOverlays />
        <div className="nav:hidden sticky top-0 z-30 flex items-center gap-2.5 px-3.5 py-2.5 bg-black text-white">
          <button onClick={() => setMob(true)} aria-label="Open menu" className="w-10 h-10 rounded-xl bg-white/[0.12] flex items-center justify-center">
            <Icon name="menu" />
          </button>
          <LogoMark size={36} />
          <Wordmark dark className="text-[1.0625rem]" />
        </div>
        <main className={bare ? 'flex-1 min-w-0' : 'flex-1 min-w-0 px-4 sm:px-8 pt-4 sm:pt-7 pb-12 flex flex-col gap-5 sm:gap-6'}>
          {!bare && (
            <div className="on-teal relative -mx-4 sm:-mx-8 nav:ml-[-1.75rem] -mt-4 sm:-mt-7 px-4 sm:px-8 nav:pl-5 py-2.5 bg-brand flex items-center justify-between gap-3">
              {/* Teal top bar on every back-office page. It reaches the right edge of the screen; next to the side menu
                  (nav width and up) it stops just 4px short of the menu, with square corners, so it reads as its own
                  bar. On phones there is no side menu, so it runs edge to edge.
                  Left: Back. Right: search (a white icon that opens into a field growing to the left), then branch,
                  notifications and profile, which have no background so they blend into the teal. */}
              <div className="flex items-center"><BackButton /></div>
              <div className="flex items-center justify-end gap-1 min-w-0">
                <SearchBar />
                <AccountBar />
              </div>
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
