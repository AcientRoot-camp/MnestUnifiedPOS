// POS update windows, for every signed-in user (mounted in App.tsx). Both cover the whole system: nothing can be used
// until the update is dealt with.
//   1. "A new update is ready": a newer version was deployed while this screen was open. The only way on is "Update
//      now" (or signing out). It waits while the till has a sale on screen (reloading would lose the sale) or is
//      locked (reloading would remove the lock).
//      Once "Update now" is used for a deploy, that same deploy is never offered again on this device, even if the
//      browser shows an old cached copy. "Update now" also asks the server for a fresh copy.
//   2. "Accept the update": after signing in on a new version, the changes are listed (data/releases.ts). The user has
//      to scroll to the end, tick that they accept the update and press "Accept". It does not close with Esc or by
//      tapping outside. Each user accepts each version once on each device, and the acceptance is written to the
//      security log.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { RELEASES, versionOf } from '../data/releases';
import { useSession } from '../lib/session';
import { secLog } from '../lib/sec';
import { setUpdateBlocking, useTillBusy } from '../lib/updateGate';

/** How often an open screen checks for a newer deploy (it also checks when the screen is looked at again). */
const CHECK_MS = 5 * 60 * 1000;

/** The built app's main script name (it changes with every deploy), read from a page's HTML. '' if not found. */
const buildOf = (html: string) => html.match(/\/assets\/index-[\w-]+\.js/)?.[0] ?? '';
/** The deploy the user last accepted with "Update now" on this device (so it is never offered twice). */
const ACCEPTED = 'ecompos.updateAccepted';
const accepted = () => { try { return localStorage.getItem(ACCEPTED) || ''; } catch { return ''; } };
/** Reload for a deploy: remember it was accepted, then load a fresh copy (?updated= skips any cached page). */
function updateTo(live: string) {
  try { localStorage.setItem(ACCEPTED, live); } catch { /* storage blocked */ }
  const u = new URL(window.location.href); u.searchParams.set('updated', String(Date.now()));
  window.location.replace(u.toString());
}

/** The newer deploy's id once the server serves a build other than the one running here ('' until then). Never on the dev server. */
function useNewBuild() {
  const [ready, setReady] = useState('');
  useEffect(() => {
    // Tidy the address after an "Update now" reload.
    try { const u = new URL(window.location.href); if (u.searchParams.has('updated')) { u.searchParams.delete('updated'); window.history.replaceState(window.history.state, '', u.toString()); } } catch { /* ignore */ }
    const mine = buildOf(document.documentElement.innerHTML);
    if (!mine) return;
    let stop = false;
    const check = async () => {
      try {
        // A fresh copy of the home page, skipping every cache. Offline or an error page: try again later.
        const r = await fetch(`/?v=${Date.now()}`, { cache: 'no-store' });
        const live = r.ok ? buildOf(await r.text()) : '';
        // A newer deploy than this screen is running, and not one already accepted here: offer it.
        if (!stop && live && live !== mine && live !== accepted()) setReady(live);
      } catch { /* offline */ }
    };
    const t = window.setInterval(check, CHECK_MS);
    const seen = () => { if (document.visibilityState === 'visible') void check(); };
    document.addEventListener('visibilitychange', seen);
    window.addEventListener('online', check);
    void check();
    return () => { stop = true; window.clearInterval(t); document.removeEventListener('visibilitychange', seen); window.removeEventListener('online', check); };
  }, []);
  return ready;
}

/**
 * The shared dark backdrop and white card. Inputs: label (id of the heading) and the card's contents.
 * While it is shown the system underneath cannot be used: the card is drawn on the page body, the app itself is made
 * "inert" (no clicks, typing or Tab), and scanners are told to ignore scans (lib/updateGate).
 * Zero Trust sign-out rules keep running underneath, and the card sits below (z 880) the "Are you still there?"
 * warning (lib/session, z 900), so that warning is never hidden.
 */
function Shell({ label, children }: { label: string; children: ReactNode }) {
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const app = document.getElementById('root');
    if (app) app.inert = true;
    setUpdateBlocking(true);
    card.current?.focus();
    return () => { if (app) app.inert = false; setUpdateBlocking(false); };
  }, []);
  return createPortal(
    <div className="no-print fixed inset-0 z-[880] bg-black/60 flex items-center justify-center p-4">
      <div ref={card} tabIndex={-1} role="alertdialog" aria-modal="true" aria-labelledby={label} className="bg-white w-full max-w-lg max-h-[calc(100dvh-32px)] overflow-y-auto rounded-[28px] p-6 flex flex-col gap-3 shadow-[0_30px_80px_rgba(0,0,0,0.4)]" style={{ outline: 'none' }}>{children}</div>
    </div>,
    document.body,
  );
}

/** "Sign out" under either window, so a shared till can be handed to someone else without accepting for them. */
function SignOutLink() {
  const { signOut } = useSession();
  return <button onClick={signOut} className="self-center text-xs font-semibold underline text-muted">Not you? Sign out</button>;
}

/**
 * "Accept the update": every release this user has not accepted yet, newest first. Inputs: user (username, keys the
 * memory on this device) and name (for the security log). Renders nothing once the newest release has been accepted.
 */
function AcceptUpdate({ user, name }: { user: string; name: string }) {
  // The key keeps its earlier name, so people who read the notes before are not asked about old releases again.
  const memo = `ecompos.readRelease.${user}`;
  const [pending, setPending] = useState(() => {
    let last = '';
    try { last = localStorage.getItem(memo) || ''; } catch { /* storage blocked */ }
    const at = RELEASES.findIndex((r) => r.id === last);
    // Never accepted any (new user or device): show just the latest. Otherwise everything newer than the last one.
    return at === -1 ? RELEASES.slice(0, 1) : RELEASES.slice(0, at);
  });
  if (!pending.length) return null;
  /** Remembers the acceptance, records it for the Admin and closes the window. */
  const accept = () => {
    try { localStorage.setItem(memo, RELEASES[0].id); } catch { /* storage blocked */ }
    secLog('Update accepted', `${name} accepted version ${versionOf(RELEASES[0])}`, 'low', user);
    setPending([]);
  };
  return <AcceptWindow releases={pending} onAccept={accept} />;
}

/**
 * The window itself. Inputs: the releases to show (newest first) and onAccept. The tick box unlocks once the end of
 * the list has been seen, and "Accept" once it is ticked.
 */
function AcceptWindow({ releases, onAccept }: { releases: typeof RELEASES; onAccept: () => void }) {
  const list = useRef<HTMLDivElement>(null);
  const [atEnd, setAtEnd] = useState(false);
  const [ticked, setTicked] = useState(false);
  const version = versionOf(releases[0]);
  /** Remembers that the end of the list has been seen (at once if it all fits without scrolling). */
  const look = () => { const el = list.current; if (el && el.scrollTop + el.clientHeight >= el.scrollHeight - 8) setAtEnd(true); };
  useEffect(() => { look(); window.addEventListener('resize', look); return () => window.removeEventListener('resize', look); }, [releases.length]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Shell label="wn-h">
      <span className="text-xs font-semibold text-brand uppercase tracking-wider">The system has been updated</span>
      {/* Heading with the system version on the right, on the same line (the newest release being shown). */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h2 id="wn-h" className="m-0 text-xl font-semibold">What’s new</h2>
        <span className="text-xs font-semibold px-3 py-1 rounded-full bg-brand-50 text-brand whitespace-nowrap" title="System version">Version {releases[0].version}</span>
      </div>
      <p className="m-0 text-sm text-sub">Read the changes and accept this update before you can use the system.</p>
      <div ref={list} onScroll={look} tabIndex={0} aria-label="List of changes" className="flex-1 min-h-[140px] overflow-y-auto flex flex-col gap-4 pr-1">
        {releases.map((r) => (
          <section key={r.id} className="flex flex-col gap-2">
            <div className="flex flex-col"><b className="text-[0.9375rem]">{r.title}</b><span className="text-xs text-muted">{r.date} · {versionOf(r)}</span></div>
            <ol className="m-0 p-0 list-none flex flex-col gap-2">
              {r.changes.map(([title, what], i) => <li key={title} className="rounded-2xl bg-canvas p-3 flex gap-3"><span aria-hidden className="w-6 h-6 flex-none rounded-full bg-black text-white text-xs font-bold flex items-center justify-center">{i + 1}</span><span className="text-sm leading-relaxed"><b className="block">{title}</b>{what}</span></li>)}
            </ol>
          </section>
        ))}
      </div>
      {!atEnd && <span role="status" className="text-sm font-medium" style={{ color: '#8a4b00' }}>↓ Scroll down to read all the changes.</span>}
      <label className={`flex items-start gap-2.5 text-sm font-medium ${atEnd ? 'cursor-pointer' : 'opacity-50'}`}><input type="checkbox" disabled={!atEnd} checked={ticked} onChange={(e) => setTicked(e.target.checked)} className="mt-0.5 w-5 h-5 flex-none accent-black" /><span>I have read the changes and I accept this update ({version}).</span></label>
      <button onClick={onAccept} disabled={!atEnd || !ticked} className="btn-primary h-12 flex-none justify-center disabled:opacity-40 disabled:cursor-not-allowed">Accept</button>
      <SignOutLink />
    </Shell>
  );
}

/** Both windows, one at a time. The "update ready" one comes before accepting the notes of the version now running. */
export default function UpdateNotice() {
  const { session } = useSession();
  const fresh = useNewBuild();
  const busy = useTillBusy();
  // Once the "update ready" window is up it stays up, whatever happens behind it.
  const [due, setDue] = useState(false);
  useEffect(() => { if (fresh && !busy) setDue(true); }, [fresh, busy]);
  if (!session) return null;
  const user = session.username || session.role;
  if (fresh && due)
    return (
      <Shell label="up-h">
        <span className="text-xs font-semibold text-brand uppercase tracking-wider">System update</span>
        <h2 id="up-h" className="m-0 text-xl font-semibold">A new update is ready</h2>
        <p className="m-0 text-sm text-sub leading-relaxed">Update now to carry on. You will then see what has changed and be asked to accept it.</p>
        <button onClick={() => updateTo(fresh)} className="btn-primary h-12 justify-center">Update now</button>
        <SignOutLink />
      </Shell>
    );
  return (
    <>
      <AcceptUpdate key={user} user={user} name={session.name || user} />
      {/* An update arrived while the till was busy: say that it is waiting, without getting in the way. */}
      {fresh && <div role="status" className="no-print pointer-events-none fixed top-1 left-1/2 -translate-x-1/2 z-[840] whitespace-nowrap rounded-full bg-[#f6c343] text-black text-[11px] font-semibold px-3 py-1 shadow-md">Update waiting · finish this sale to continue</div>}
    </>
  );
}
