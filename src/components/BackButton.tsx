// Back button on the left of the teal top bar. Hidden on the home screen; goes to the previous screen, or one level up.
import { useLocation, useNavigate } from 'react-router-dom';

export default function BackButton() {
  const loc = useLocation();
  const nav = useNavigate();
  if (loc.pathname === '/' || loc.pathname === '') return null;
  const up = '/' + loc.pathname.split('/').filter(Boolean).slice(0, -1).join('/');
  const go = () => { const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0; if (idx > 0) nav(-1); else nav(up); };
  return (
    // No background of its own: white text and arrow straight on the teal top bar (AppLayout), like the branch,
    // bell and profile controls. The arrow sits in a thin white ring; hover adds a faint white wash.
    <button onClick={go} aria-label="Go back" title="Back" className="group inline-flex items-center gap-2 h-11 pl-1.5 pr-3.5 rounded-full text-white text-sm font-semibold hover:bg-white/10 transition-colors">
      <span className="w-7 h-7 rounded-full border-2 border-white/80 flex items-center justify-center group-hover:bg-white group-hover:text-brand transition-colors" aria-hidden>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
      </span>
      Back
    </button>
  );
}
