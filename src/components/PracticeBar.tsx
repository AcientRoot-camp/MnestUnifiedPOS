// The "Practice mode" tag shown on every screen while a demo account is signed in, so nobody mistakes practice
// records for the business's real ones. It also resets the practice area (lib/practice.ts).
import { useState } from 'react';
import { inPractice, resetPractice } from '../lib/practice';
import { portalUrl } from '../lib/site';

/**
 * PracticeBar component.
 * Inputs: none. Output: a slim upright tag on the left edge of the screen with a "Reset" button (tap twice, so practice
 * data is not wiped by accident); nothing at all outside practice mode. Never printed.
 * It sits on the left edge because every screen has a margin there, while the top is filled by headers and till buttons.
 */
export default function PracticeBar() {
  const [sure, setSure] = useState(false);
  if (!inPractice()) return null;
  const reset = () => {
    if (!sure) return setSure(true);
    resetPractice();
    window.location.assign(portalUrl());
  };
  return (
    <div role="status" title="Practice mode: your real records are not changed" className="no-print fixed z-[850] left-0 top-1/2 -translate-y-1/2 [writing-mode:vertical-rl] flex items-center gap-1 whitespace-nowrap rounded-r-lg bg-[#f6c343] text-black text-[11px] leading-[14px] font-semibold pt-2 pb-0.5 shadow-md">
      <span>Practice mode</span>
      <button onClick={reset} onBlur={() => setSure(false)} className="rounded bg-black text-white px-0 py-1.5">{sure ? 'Tap again to reset' : 'Reset'}</button>
    </div>
  );
}
