/**
 * Test-environment polyfills for animation components.
 *
 * Motion's `whileInView` relies on `IntersectionObserver`, which is not
 * available in Vitest's default `node` environment. These stubs let client
 * components with viewport-triggered animations render in tests without
 * affecting production behavior.
 */

class IntersectionObserverStub {
  readonly root = null;
  readonly rootMargin = "";
  readonly thresholds = [];

  constructor(private readonly callback: IntersectionObserverCallback) {}

  observe(target: Element): void {
    // Report the element as visible so entrance animations resolve.
    const entry = {
      isIntersecting: true,
      target,
      boundingClientRect: target.getBoundingClientRect ? target.getBoundingClientRect() : ({} as DOMRectReadOnly),
      intersectionRatio: 1,
      intersectionRect: (target.getBoundingClientRect ? target.getBoundingClientRect() : {}) as DOMRectReadOnly,
      time: 0,
    } as unknown as IntersectionObserverEntry;

    this.callback([entry], this as unknown as IntersectionObserver);
  }

  unobserve(): void {
    // no-op
  }

  disconnect(): void {
    // no-op
  }

  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
}

function installPolyfills(): void {
  if (typeof window === "undefined") {
    return;
  }

  if (!window.IntersectionObserver) {
    window.IntersectionObserver =
      IntersectionObserverStub as unknown as typeof IntersectionObserver;
  }

  if (!window.matchMedia) {
    window.matchMedia = ((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;
  }
}

installPolyfills();