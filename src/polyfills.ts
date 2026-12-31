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
  (window as unknown as { __KK_POLYFILLED_ABORT__?: boolean }).__KK_POLYFILLED_ABORT__ = true;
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

// Samsung Tizen 3.0 / 4.0 (Chrome 47–56) polyfills
if (typeof Object.values !== 'function') {
  Object.values = function valuesPolyfill<T>(obj: { [s: string]: T } | ArrayLike<T>): T[] {
    const keys = Object.keys(obj);
    const out: T[] = [];
    for (let i = 0; i < keys.length; i++) {
      out.push((obj as Record<string, T>)[keys[i]]);
    }
    return out;
  };
}

if (typeof Object.entries !== 'function') {
  Object.entries = function entriesPolyfill<T>(
    obj: { [s: string]: T } | ArrayLike<T>
  ): [string, T][] {
    const keys = Object.keys(obj);
    const out: [string, T][] = [];
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      out.push([k, (obj as Record<string, T>)[k]]);
    }
    return out;
  };
}

if (typeof String.prototype.padStart !== 'function') {
  String.prototype.padStart = function padStartPolyfill(
    targetLength: number,
    padString?: string
  ): string {
    const str = String(this);
    const len = targetLength >> 0;
    if (str.length >= len) return str;
    let pad = padString === undefined ? ' ' : String(padString);
    if (!pad) return str;
    let needed = len - str.length;
    while (pad.length < needed) pad += pad;
    return pad.slice(0, needed) + str;
  };
}

if (typeof String.prototype.padEnd !== 'function') {
  String.prototype.padEnd = function padEndPolyfill(
    targetLength: number,
    padString?: string
  ): string {
    const str = String(this);
    const len = targetLength >> 0;
    if (str.length >= len) return str;
    let pad = padString === undefined ? ' ' : String(padString);
    if (!pad) return str;
    let needed = len - str.length;
    while (pad.length < needed) pad += pad;
    return str + pad.slice(0, needed);
  };
}

if (typeof String.prototype.trimStart !== 'function') {
  String.prototype.trimStart = function trimStartPolyfill(): string {
    return String(this).replace(/^\s+/, '');
  };
}

if (typeof String.prototype.trimEnd !== 'function') {
  String.prototype.trimEnd = function trimEndPolyfill(): string {
    return String(this).replace(/\s+$/, '');
  };
}

if (typeof Array.prototype.includes !== 'function') {
  Array.prototype.includes = function includesPolyfill<T>(
    this: T[],
    searchElement: T,
    fromIndex?: number
  ): boolean {
    const len = this.length >>> 0;
    if (len === 0) return false;
    let k = Math.max(
      (fromIndex || 0) >= 0 ? fromIndex || 0 : len - Math.abs(fromIndex || 0),
      0
    );
    while (k < len) {
      const cur = this[k];
      if (cur === searchElement || (cur !== cur && searchElement !== searchElement)) {
        return true;
      }
      k++;
    }
    return false;
  };
}

if (typeof NodeList !== 'undefined' && NodeList.prototype && !NodeList.prototype.forEach) {
  (NodeList.prototype as unknown as { forEach: typeof Array.prototype.forEach }).forEach =
    Array.prototype.forEach;
}

if (typeof window.URLSearchParams === 'undefined') {
  class SimpleURLSearchParams {
    private pairs: Array<[string, string]> = [];
    constructor(init?: string | Record<string, string>) {
      if (typeof init === 'string') {
        const clean = init.charAt(0) === '?' ? init.slice(1) : init;
        if (clean) {
          const parts = clean.split('&');
          for (let i = 0; i < parts.length; i++) {
            const eq = parts[i].indexOf('=');
            const k = eq >= 0 ? parts[i].slice(0, eq) : parts[i];
            const v = eq >= 0 ? parts[i].slice(eq + 1) : '';
            this.pairs.push([
              decodeURIComponent(k.replace(/\+/g, ' ')),
              decodeURIComponent(v.replace(/\+/g, ' ')),
            ]);
          }
        }
      } else if (init && typeof init === 'object') {
        const keys = Object.keys(init);
        for (let i = 0; i < keys.length; i++) {
          this.pairs.push([keys[i], String(init[keys[i]])]);
        }
      }
    }
    append(name: string, value: string) {
      this.pairs.push([String(name), String(value)]);
    }
    set(name: string, value: string) {
      const k = String(name);
      const v = String(value);
      this.pairs = this.pairs.filter((p) => p[0] !== k);
      this.pairs.push([k, v]);
    }
    get(name: string): string | null {
      for (let i = 0; i < this.pairs.length; i++) {
        if (this.pairs[i][0] === name) return this.pairs[i][1];
      }
      return null;
    }
    has(name: string): boolean {
      return this.get(name) !== null;
    }
    delete(name: string) {
      this.pairs = this.pairs.filter((p) => p[0] !== name);
    }
    toString(): string {
      return this.pairs
        .map((p) => `${encodeURIComponent(p[0])}=${encodeURIComponent(p[1])}`)
        .join('&');
    }
  }
  (window as unknown as { URLSearchParams: unknown }).URLSearchParams = SimpleURLSearchParams;
}


