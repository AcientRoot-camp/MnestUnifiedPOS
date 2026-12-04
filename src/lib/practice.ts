// Practice mode: the separate area demo accounts work in.
//
// Demo sign-in details are shared for training, yet demo users must be able to try everything, including accounts,
// security, backups and approvals. So a demo sign-in switches this browser TAB to its own copy of the app's storage:
// every key is read and written under the "demo:" prefix, and the business's real records are never touched.
//
// Rules that keep the two apart:
//   • main.tsx imports this file FIRST, so the switch happens before any other module reads storage;
//   • this file imports nothing, for the same reason;
//   • the switch can be turned on while a page is open but never off. Leaving practice mode only clears the tab's
//     mark and reloads, so nothing a demo screen still holds in memory can be written to the real records.

/** Tab mark (sessionStorage): this tab is in practice mode. It disappears when the tab is closed. */
const FLAG = 'ecompos.practice';
/** Prefix of every practice record in the browser's storage. */
const PREFIX = 'demo:';

let active = false;
/** The browser's own storage, kept so practice data can be cleared even while the practice copy is in place. */
let real: Storage | null = null;

/** Output: true while this page is reading and writing practice records. */
export const inPractice = () => active;

/** The names of all practice records, without their prefix. Input: the real storage. */
const practiceKeys = (s: Storage) => {
  const out: string[] = [];
  for (let i = 0; i < s.length; i++) {
    const k = s.key(i);
    if (k?.startsWith(PREFIX)) out.push(k.slice(PREFIX.length));
  }
  return out;
};

/**
 * Put the practice copy in place of window.localStorage, and keep screens in other practice tabs up to date.
 * Output: true when the copy is in place; false when the browser does not allow it (the caller must then refuse
 * the demo sign-in rather than let it use the real records).
 */
function install(): boolean {
  if (active) return true;
  try {
    const s = window.localStorage;
    const copy: Storage = {
      getItem: (k) => s.getItem(PREFIX + k),
      setItem: (k, v) => s.setItem(PREFIX + k, v),
      removeItem: (k) => s.removeItem(PREFIX + k),
      clear: () => practiceKeys(s).forEach((k) => s.removeItem(PREFIX + k)),
      key: (i) => practiceKeys(s)[i] ?? null,
      get length() { return practiceKeys(s).length; },
    };
    Object.defineProperty(window, 'localStorage', { configurable: true, get: () => copy });
    if (window.localStorage !== copy) return false;
    real = s;
    active = true;
    // Marks the page so printed receipts and documents are stamped as practice (index.css).
    document.documentElement.classList.add('practice');
    // Another tab changed a practice record: tell open screens, which listen for the un-prefixed name.
    window.addEventListener('storage', (e) => {
      if (e.key?.startsWith(PREFIX)) window.dispatchEvent(new CustomEvent('ecompos:persist', { detail: { key: e.key.slice(PREFIX.length) } }));
    });
    // Links to this site that open a new tab would otherwise start that tab outside practice mode.
    document.addEventListener('click', (e) => {
      const a = (e.target as Element | null)?.closest?.('a[target="_blank"]') as HTMLAnchorElement | null;
      if (a && a.origin === window.location.origin) a.rel = 'opener';
    }, true);
    return true;
  } catch {
    return false;
  }
}

/** Start practice mode for a demo sign-in. Output: false when this browser cannot keep a separate practice area. */
export function enterPractice(): boolean {
  try {
    if (!install()) return false;
    window.sessionStorage.setItem(FLAG, '1');
    return true;
  } catch {
    return false;
  }
}

/** Forget that this tab was in practice mode. The caller must reload the page straight afterwards. */
export function leavePractice() {
  try { window.sessionStorage.removeItem(FLAG); } catch { /* storage blocked: the mark could not have been set */ }
}

/** Delete every practice record on this device and leave practice mode. The caller must reload straight afterwards. */
export function resetPractice() {
  if (!real) return;
  const s = real;
  practiceKeys(s).forEach((k) => s.removeItem(PREFIX + k));
  leavePractice();
}

// On page load: carry on in practice mode only when the tab is marked AND a demo user is still signed in there.
// Otherwise (signed out, or practice data reset in another tab) the tab goes back to the real records.
try {
  if (window.sessionStorage.getItem(FLAG)) {
    if (window.localStorage.getItem(`${PREFIX}ecompos.session`)) install();
    else leavePractice();
  }
} catch {
  /* storage blocked: nothing to resume */
}
