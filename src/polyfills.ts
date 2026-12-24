// Lightweight polyfills for older Android TV / Projector Chromium WebViews (Chrome 55–85)

if (typeof globalThis === 'undefined') {
  (window as unknown as { globalThis: Window }).globalThis = window;
}

if (typeof window.queueMicrotask !== 'function') {
  window.queueMicrotask = (cb: VoidFunction) => {
    Promise.resolve()
      .then(cb)
      .catch((err) => {
        setTimeout(() => {
          throw err;
        }, 0);
      });
  };
}

if (typeof Object.fromEntries !== 'function') {
  Object.fromEntries = function fromEntries<T = unknown>(
    entries: Iterable<readonly [PropertyKey, T]>
  ): { [k: string]: T } {
    const out: { [k: string]: T } = {};
    for (const pair of entries) {
      out[String(pair[0])] = pair[1];
    }
    return out;
  };
}

if (typeof (Object as unknown as { hasOwn?: unknown }).hasOwn !== 'function') {
  (Object as unknown as { hasOwn: (o: object, k: PropertyKey) => boolean }).hasOwn = (o, k) =>
    Object.prototype.hasOwnProperty.call(o, k);
}

if (typeof Array.prototype.at !== 'function') {
  Array.prototype.at = function at<T>(this: T[], index: number): T | undefined {
    const i = index < 0 ? this.length + index : index;
    return i >= 0 && i < this.length ? this[i] : undefined;
  };
}

if (typeof String.prototype.replaceAll !== 'function') {
  String.prototype.replaceAll = function replaceAll(
    searchValue: string | RegExp,
    replaceValue: string | ((substring: string, ...args: unknown[]) => string)
  ): string {
    if (searchValue instanceof RegExp) {
      return this.replace(searchValue, replaceValue as string);
    }
    return this.split(String(searchValue)).join(
      typeof replaceValue === 'function' ? replaceValue(String(searchValue)) : String(replaceValue)
    );
  };
}

if (typeof window.AbortController === 'undefined') {
  class SimpleAbortSignal {
    aborted = false;
    private listeners: Array<() => void> = [];
    addEventListener(_type: string, fn: () => void) {
      if (this.aborted) {
        fn();
      } else {
        this.listeners.push(fn);
      }
    }
    removeEventListener(_type: string, fn: () => void) {
      this.listeners = this.listeners.filter((l) => l !== fn);
    }
    _trigger() {
      if (this.aborted) return;
      this.aborted = true;
      const list = this.listeners.slice();
      this.listeners = [];
      for (let i = 0; i < list.length; i++) {
        try {
          list[i]();
        } catch {
          // Ignore listener error
        }
      }
    }
  }

  class SimpleAbortController {
    signal = new SimpleAbortSignal();
    abort() {
      this.signal._trigger();
    }
  }

  (window as unknown as { AbortController: unknown }).AbortController = SimpleAbortController;
  (window as unknown as { AbortSignal: unknown }).AbortSignal = SimpleAbortSignal;
}

if (typeof window.ResizeObserver === 'undefined') {
  class NoopResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  (window as unknown as { ResizeObserver: unknown }).ResizeObserver = NoopResizeObserver;
}

if (typeof Promise.prototype.finally !== 'function') {
  Promise.prototype.finally = function finallyPolyfill<T>(
    this: Promise<T>,
    onFinally?: (() => void) | null
  ): Promise<T> {
    const cb = typeof onFinally === 'function' ? onFinally : () => {};
    return this.then(
      (value) => Promise.resolve(cb()).then(() => value),
      (reason) =>
        Promise.resolve(cb()).then(() => {
          throw reason;
        })
    );
  };
}

if (typeof Promise.allSettled !== 'function') {
  Promise.allSettled = function allSettledPolyfill<T>(
    promises: Iterable<T | PromiseLike<T>>
  ): Promise<PromiseSettledResult<Awaited<T>>[]> {
    const arr = Array.from(promises);
    return Promise.all(
      arr.map((p) =>
        Promise.resolve(p).then(
          (value) => ({ status: 'fulfilled' as const, value: value as Awaited<T> }),
          (reason) => ({ status: 'rejected' as const, reason })
        )
      )
    );
  };
}

if (typeof Array.prototype.flat !== 'function') {
  (Array.prototype as unknown as { flat: (depth?: number) => unknown[] }).flat = function flatPolyfill(
    this: unknown[],
    depth?: number
  ): unknown[] {
    const maxDepth = typeof depth === 'number' ? depth : 1;
    const result: unknown[] = [];
    const flatten = (items: unknown[], d: number) => {
      for (let i = 0; i < items.length; i++) {
        const val = items[i];
        if (Array.isArray(val) && d > 0) {
          flatten(val, d - 1);
        } else {
          result.push(val);
        }
      }
    };
    flatten(this, maxDepth);
    return result;
  };
}

if (typeof Array.prototype.flatMap !== 'function') {
  Array.prototype.flatMap = function flatMapPolyfill<T, U>(
    this: T[],
    callback: (value: T, index: number, array: T[]) => U | readonly U[],
    thisArg?: unknown
  ): U[] {
    const result: U[] = [];
    for (let i = 0; i < this.length; i++) {
      const mapped = callback.call(thisArg, this[i], i, this);
      if (Array.isArray(mapped)) {
        for (let j = 0; j < mapped.length; j++) {
          result.push(mapped[j] as U);
        }
      } else {
        result.push(mapped as U);
      }
    }
    return result;
  };
}

