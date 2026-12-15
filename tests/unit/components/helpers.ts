import { vi } from "vitest";

/*
 * Stand-ins for browser features jsdom does not have. Each test file that
 * needs one calls the helper itself and removes it again with
 * vi.unstubAllGlobals() in afterEach, so nothing leaks between files.
 */

/** Makes `prefers-reduced-motion: reduce` report as on (or off again). */
export function stubReducedMotion(reduce: boolean) {
  vi.stubGlobal(
    "matchMedia",
    (query: string) =>
      ({
        matches: reduce && query.includes("prefers-reduced-motion"),
        media: query,
        onchange: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => false,
      }) as MediaQueryList,
  );
}

export interface FakeIntersectionObserver {
  /** Elements being watched right now. */
  observed: Element[];
  disconnected: boolean;
  options: IntersectionObserverInit | undefined;
  /** Plays the browser's part: reports the watched elements as on or off screen. */
  report: (isIntersecting: boolean) => void;
}

/**
 * Installs an IntersectionObserver that does nothing until a test calls
 * `report()`. Returns the list of observers created so far.
 */
export function stubIntersectionObserver(): FakeIntersectionObserver[] {
  const created: FakeIntersectionObserver[] = [];

  class StubObserver {
    private readonly record: FakeIntersectionObserver;

    constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
      this.record = {
        observed: [],
        disconnected: false,
        options,
        report: (isIntersecting) => {
          const entries = this.record.observed.map((target) => ({ isIntersecting, target }) as IntersectionObserverEntry);
          callback(entries, this as unknown as IntersectionObserver);
        },
      };
      created.push(this.record);
    }

    observe(element: Element) {
      this.record.observed.push(element);
    }

    unobserve(element: Element) {
      this.record.observed = this.record.observed.filter((item) => item !== element);
    }

    disconnect() {
      this.record.observed = [];
      this.record.disconnected = true;
    }

    takeRecords() {
      return [];
    }
  }

  vi.stubGlobal("IntersectionObserver", StubObserver);
  return created;
}

export interface FakeResizeObserver {
  observed: Element[];
  /** Plays the browser's part: says the watched elements changed size. */
  report: () => void;
}

/** Installs a ResizeObserver that does nothing until a test calls `report()`. */
export function stubResizeObserver(): FakeResizeObserver[] {
  const created: FakeResizeObserver[] = [];

  class StubObserver {
    private readonly record: FakeResizeObserver;

    constructor(callback: ResizeObserverCallback) {
      this.record = {
        observed: [],
        report: () => callback([], this as unknown as ResizeObserver),
      };
      created.push(this.record);
    }

    observe(element: Element) {
      this.record.observed.push(element);
    }

    unobserve(element: Element) {
      this.record.observed = this.record.observed.filter((item) => item !== element);
    }

    disconnect() {
      this.record.observed = [];
    }
  }

  vi.stubGlobal("ResizeObserver", StubObserver);
  return created;
}

/**
 * Next's <Link> hands a click to the browser when there is no router, and
 * jsdom cannot load another page. This cancels the page load (and only that:
 * onClick handlers still run), the way the real router would.
 */
export function stopPageLoads() {
  const cancel = (event: Event) => event.preventDefault();
  window.addEventListener("click", cancel, { capture: true });
  return () => window.removeEventListener("click", cancel, { capture: true });
}

/** A promise a test can settle by hand, to hold a server action "in flight". */
export function deferred<Value>() {
  let resolve!: (value: Value) => void;
  const promise = new Promise<Value>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}
