// Shared switches between the update windows (components/UpdateNotice.tsx) and the screens that sell or scan.
//   • "blocking": an update window is covering the system, so scans and keyboard shortcuts must be ignored;
//   • "till busy": the till has a sale on screen or is locked, so an update that reloads the page has to wait.
// Neither is saved: both describe only what is on this screen right now.
import { useSyncExternalStore } from 'react';

let blocking = false;
let busy = false;
const listeners = new Set<() => void>();

/** Output: true while an update window is covering the system. */
export const updateBlocking = () => blocking;
/** Input: whether an update window is now covering the system. */
export const setUpdateBlocking = (v: boolean) => { blocking = v; };

/**
 * Input: whether the till must not be reloaded now. True with a sale on screen (it is not saved) and while the till is
 * locked (Zero Trust: the lock is not saved either, so a reload would open the till without the password).
 * Tells anything watching with useTillBusy.
 */
export const setTillBusy = (v: boolean) => {
  if (v === busy) return;
  busy = v;
  listeners.forEach((f) => f());
};

/** React hook. Output: true while the till must not be reloaded. */
export const useTillBusy = () =>
  useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f); }; }, () => busy);
