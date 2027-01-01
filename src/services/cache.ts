import { CacheStats } from '../types/movie';

interface CacheRecord<T = unknown> {
  key: string;
  category: 'list' | 'detail' | 'meta';
  data: T;
  savedAt: number;
  ttlMs: number;
  staleMs: number;
  sizeBytes: number;
}

export interface CacheLookup<T> {
  data: T;
  isStale: boolean;
  source: 'ram' | 'disk';
}

const DB_NAME = 'kkphim_tv_cache_v2';
const STORE_NAME = 'api_responses';
const DB_VERSION = 1;
const MAX_RAM_ITEMS = 80;
const MAX_DISK_ITEMS = 260;

function isSmartTvDevice(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const w = window as unknown as { tizen?: unknown; webapis?: unknown; webOS?: unknown };
  if (w.tizen || w.webapis || w.webOS) return true;
  const ua = navigator.userAgent || '';
  if (
    /Tizen|SMART-TV|SmartTV|Web0S|NetCast|HbbTV|BRAVIA|AFT|MIBOX|SHIELD|Projector|Viera|Aquos|Hisense|Philips|CrKey/i.test(
      ua
    )
  ) {
    return true;
  }
  return /X11;\s*Linux/i.test(ua) && /SamsungBrowser/i.test(ua);
}

class TwoTierCache {
  private ram = new Map<string, CacheRecord>();
  private dbPromise: Promise<IDBDatabase | null> | null = null;
  private diskDisabled = isSmartTvDevice();

  private openDb(): Promise<IDBDatabase | null> {
    if (this.diskDisabled || typeof indexedDB === 'undefined') {
      return Promise.resolve(null);
    }
    if (this.dbPromise) return this.dbPromise;

    this.dbPromise = new Promise((resolve) => {
      let settled = false;
      const finish = (db: IDBDatabase | null, disableDisk = false) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (disableDisk) {
          this.diskDisabled = true;
        }
        resolve(db);
      };

      // Samsung Tizen TV browsers can silently stall indexedDB.open() forever;
      // fall back to fast in-memory RAM cache if disk DB doesn't open within 400ms.
      const timer = setTimeout(() => finish(null, true), 400);

      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            const store = db.createObjectStore(STORE_NAME, { keyPath: 'key' });
            store.createIndex('savedAt', 'savedAt', { unique: false });
          }
        };
        req.onsuccess = () => finish(req.result, false);
        req.onerror = () => finish(null, true);
        req.onblocked = () => finish(null, true);
      } catch {
        finish(null, true);
      }
    });

    return this.dbPromise;
  }

  private setRam(key: string, record: CacheRecord): void {
    if (this.ram.has(key)) {
      this.ram.delete(key);
    }
    this.ram.set(key, record);
    // Strict LRU eviction so 1GB projectors never bloat memory
    if (this.ram.size > MAX_RAM_ITEMS) {
      const oldestKey = this.ram.keys().next().value;
      if (oldestKey !== undefined) {
        this.ram.delete(oldestKey);
      }
    }
  }

  public getRamSync<T>(key: string): CacheLookup<T> | null {
    const rec = this.ram.get(key) as CacheRecord<T> | undefined;
    if (!rec) return null;

    const age = Date.now() - rec.savedAt;
    if (age > rec.staleMs) {
      this.ram.delete(key);
      return null;
    }

    // Refresh LRU position
    this.ram.delete(key);
    this.ram.set(key, rec);

    return {
      data: rec.data,
      isStale: age > rec.ttlMs,
      source: 'ram',
    };
  }

  public async get<T>(key: string): Promise<CacheLookup<T> | null> {
    const ramHit = this.getRamSync<T>(key);
    if (ramHit) return ramHit;

    const db = await this.openDb();
    if (!db) return null;

    return new Promise((resolve) => {
      let settled = false;
      const done = (val: CacheLookup<T> | null) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(val);
      };
      const timer = setTimeout(() => done(null), 400);

      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(key);
        req.onsuccess = () => {
          const rec = req.result as CacheRecord<T> | undefined;
          if (!rec) {
            done(null);
            return;
          }
          const age = Date.now() - rec.savedAt;
          if (age > rec.staleMs) {
            void this.deleteFromDisk(key);
            done(null);
            return;
          }
          this.setRam(key, rec);
          done({
            data: rec.data,
            isStale: age > rec.ttlMs,
            source: 'disk',
          });
        };
        req.onerror = () => done(null);
        tx.onerror = () => done(null);
        tx.onabort = () => done(null);
      } catch {
        done(null);
      }
    });
  }

  public async set<T>(
    key: string,
    data: T,
    options: { category: 'list' | 'detail' | 'meta'; ttlMs: number; staleMs: number }
  ): Promise<void> {
    let sizeBytes = 1024;
    try {
      sizeBytes = new Blob([JSON.stringify(data)]).size;
    } catch {
      sizeBytes = 2048;
    }

    const record: CacheRecord<T> = {
      key,
      category: options.category,
      data,
      savedAt: Date.now(),
      ttlMs: options.ttlMs,
      staleMs: options.staleMs,
      sizeBytes,
    };

    this.setRam(key, record);

    const db = await this.openDb();
    if (!db) return;

    await new Promise<void>((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve();
      };
      const timer = setTimeout(done, 1000);
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        store.put(record);
        tx.oncomplete = done;
        tx.onerror = done;
        tx.onabort = done;
      } catch {
        done();
      }
    });

    // Opportunistic pruning when disk store grows large
    if (Math.random() < 0.12) {
      void this.pruneDisk();
    }
  }

  private async deleteFromDisk(key: string): Promise<void> {
    const db = await this.openDb();
    if (!db) return;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  private async pruneDisk(): Promise<void> {
    const db = await this.openDb();
    if (!db) return;

    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const index = store.index('savedAt');
        const countReq = store.count();

        countReq.onsuccess = () => {
          const total = countReq.result;
          if (total <= MAX_DISK_ITEMS) {
            resolve();
            return;
          }
          let toDelete = total - Math.floor(MAX_DISK_ITEMS * 0.8);
          const cursorReq = index.openCursor();
          cursorReq.onsuccess = () => {
            const cursor = cursorReq.result;
            if (cursor && toDelete > 0) {
              cursor.delete();
              toDelete--;
              cursor.continue();
            }
          };
        };
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  public async clearAll(): Promise<void> {
    this.ram.clear();
    const db = await this.openDb();
    if (!db) return;

    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  public async getStats(): Promise<CacheStats> {
    const stats: CacheStats = {
      ramEntries: this.ram.size,
      diskEntries: 0,
      listEntries: 0,
      detailEntries: 0,
      estimatedKb: 0,
    };

    const db = await this.openDb();
    if (!db) {
      let bytes = 0;
      this.ram.forEach((rec) => {
        bytes += rec.sizeBytes;
        if (rec.category === 'list') stats.listEntries++;
        if (rec.category === 'detail') stats.detailEntries++;
      });
      stats.estimatedKb = Math.round(bytes / 1024);
      return stats;
    }

    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.getAll();
        req.onsuccess = () => {
          const rows = (req.result as CacheRecord[]) || [];
          let bytes = 0;
          stats.diskEntries = rows.length;
          for (const row of rows) {
            bytes += row.sizeBytes || 0;
            if (row.category === 'list') stats.listEntries++;
            if (row.category === 'detail') stats.detailEntries++;
          }
          stats.estimatedKb = Math.round(bytes / 1024);
          resolve(stats);
        };
        req.onerror = () => resolve(stats);
      } catch {
        resolve(stats);
      }
    });
  }
}

export const apiCache = new TwoTierCache();
