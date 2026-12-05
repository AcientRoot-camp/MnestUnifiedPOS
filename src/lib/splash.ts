// The POS loading screen: the MNEST logo shown while the system opens, before the sign-in page.
// The screen itself is plain HTML in index.html (#splash), so it appears at once, before any of the app has been
// downloaded. This file only takes it away again once the app is on screen.

/** The logo stays up for 4 seconds before the sign-in page. Its colour fill (index.html: .1s + 3.8s) ends just before. */
const MIN_MS = 4000;

/**
 * Fades out and removes the loading screen. Call straight after the app is first rendered.
 * Input: noWait. True for someone already signed in (they are not kept waiting) and on the online store: the screen
 * goes as soon as the app is ready.
 */
export function hideSplash(noWait: boolean) {
  const el = document.getElementById('splash');
  if (!el) return;
  // The short minimum lets the app paint underneath before the screen starts to fade.
  // Counted from when the logo appeared (index.html notes it), so a slow start does not cut the animation short.
  const shownFor = performance.now() - Number(document.documentElement.dataset.bootAt || 0);
  const wait = Math.max(50, noWait ? 0 : MIN_MS - shownFor);
  window.setTimeout(() => {
    el.classList.add('done');
    window.setTimeout(() => el.remove(), 300); // after the fade (index.html: .25s)
  }, wait);
}
