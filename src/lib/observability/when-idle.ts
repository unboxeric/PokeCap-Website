/**
 * Runs `task` once the browser has nothing more urgent to do, so optional
 * extras (error reporting, analytics) are not downloaded while the page is
 * still loading its own code, pictures and fonts.
 *
 * Waits for the page's "load" event first, then for an idle moment. Browsers
 * without requestIdleCallback (Safari before 18) get a short timer instead.
 * `timeoutMs` is the longest the idle wait may take on a busy page.
 *
 * Returns a function that cancels the task if it has not run yet.
 */
export function whenIdle(task: () => void, timeoutMs = 4000): () => void {
  if (typeof window === "undefined") return () => {};

  let cancelled = false;
  let cancelWait = () => {};

  const run = () => {
    if (!cancelled) task();
  };

  const waitForIdle = () => {
    if (cancelled) return;
    if (typeof window.requestIdleCallback === "function") {
      const handle = window.requestIdleCallback(run, { timeout: timeoutMs });
      cancelWait = () => window.cancelIdleCallback(handle);
    } else {
      const handle = window.setTimeout(run, 1500);
      cancelWait = () => window.clearTimeout(handle);
    }
  };

  if (document.readyState === "complete") {
    waitForIdle();
  } else {
    // A request that never finishes would hold "load" back for ever, so stop waiting for it after a while.
    let waited = false;
    const afterLoad = () => {
      if (waited) return;
      waited = true;
      window.removeEventListener("load", afterLoad);
      window.clearTimeout(fallback);
      waitForIdle();
    };
    const fallback = window.setTimeout(afterLoad, 10_000);
    window.addEventListener("load", afterLoad);
    cancelWait = () => {
      window.removeEventListener("load", afterLoad);
      window.clearTimeout(fallback);
    };
  }

  return () => {
    cancelled = true;
    cancelWait();
  };
}
