import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { OperationType, getDb, handleFirestoreError } from './firebase';

export interface SiteOverviewData {
  totalVisits: number;
  totalMovieViews: number;
}

export interface DailyStatData {
  date: string;
  visits: number;
  movieViews: number;
}

export interface TopMovieStat {
  slug: string;
  name: string;
  year: string;
  posterUrl: string;
  views: number;
}

export interface LiveStatsState {
  overview: SiteOverviewData;
  today: DailyStatData;
  topMovies: TopMovieStat[];
}

const SLUG_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

export function getDateKey(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function formatShortDate(dateKey: string): string {
  const parts = dateKey.split('-');
  if (parts.length !== 3) return dateKey;
  return `${parts[2]}/${parts[1]}`;
}

function sanitizeSlug(raw: string): string | null {
  const trimmed = (raw || '').trim().slice(0, 128);
  return SLUG_REGEX.test(trimmed) ? trimmed : null;
}

function sanitizeName(raw: string): string {
  const clean = (raw || '').trim().slice(0, 160);
  return clean || 'Phim';
}

function sanitizeYear(raw?: string | number): string {
  if (raw === undefined || raw === null) return '';
  return String(raw).trim().slice(0, 16);
}

function sanitizePosterUrl(raw?: string): string {
  const url = (raw || '').trim();
  if (!url || url.length > 400) return '';
  return /^https?:\/\/.+/.test(url) ? url : '';
}

function hasSessionFlag(key: string): boolean {
  try {
    return sessionStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

function setSessionFlag(key: string): void {
  try {
    sessionStorage.setItem(key, '1');
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

/**
 * Safely logs structured Firestore error without crashing TV playback UI.
 */
function reportAnalyticsError(error: unknown, op: OperationType, path: string): void {
  try {
    handleFirestoreError(error, op, path);
  } catch {
    // Already logged with full FirestoreErrorInfo JSON by handleFirestoreError
  }
}

async function incrementOverviewCounter(field: 'totalVisits' | 'totalMovieViews'): Promise<void> {
  const firestore = getDb();
  if (!firestore) return;
  const ref = doc(firestore, 'site_stats', 'overview');
  try {
    await runTransaction(firestore, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) {
        tx.set(ref, {
          totalVisits: field === 'totalVisits' ? 1 : 0,
          totalMovieViews: field === 'totalMovieViews' ? 1 : 0,
          updatedAt: serverTimestamp(),
        });
      } else {
        const data = snap.data() as Partial<SiteOverviewData>;
        const current = typeof data[field] === 'number' ? data[field]! : 0;
        tx.update(ref, {
          [field]: current + 1,
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    reportAnalyticsError(error, OperationType.WRITE, 'site_stats/overview');
  }
}

async function incrementDailyCounter(
  dateKey: string,
  field: 'visits' | 'movieViews'
): Promise<void> {
  const firestore = getDb();
  if (!firestore) return;
  const path = `daily_stats/${dateKey}`;
  const ref = doc(firestore, 'daily_stats', dateKey);
  try {
    await runTransaction(firestore, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) {
        tx.set(ref, {
          date: dateKey,
          visits: field === 'visits' ? 1 : 0,
          movieViews: field === 'movieViews' ? 1 : 0,
          updatedAt: serverTimestamp(),
        });
      } else {
        const data = snap.data() as Partial<DailyStatData>;
        const current = typeof data[field] === 'number' ? data[field]! : 0;
        tx.update(ref, {
          [field]: current + 1,
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    reportAnalyticsError(error, OperationType.WRITE, path);
  }
}

/**
 * Counts 1 visit per browser session per day to avoid inflating stats on refresh.
 */
export async function trackSiteVisit(): Promise<void> {
  const today = getDateKey(0);
  const flagKey = `kkphim_visit_${today}`;
  if (hasSessionFlag(flagKey)) return;
  setSessionFlag(flagKey);

  await Promise.all([
    incrementOverviewCounter('totalVisits'),
    incrementDailyCounter(today, 'visits'),
  ]);
}

/**
 * Counts 1 view per movie per browser session per day and updates leaderboard + global/daily counters.
 */
export async function trackMovieView(
  movie: { slug: string; name: string; year?: string | number },
  posterUrl?: string
): Promise<void> {
  const firestore = getDb();
  if (!firestore) return;
  const slug = sanitizeSlug(movie.slug);
  if (!slug) return;

  const today = getDateKey(0);
  const flagKey = `kkphim_mv_${slug}_${today}`;
  if (hasSessionFlag(flagKey)) return;
  setSessionFlag(flagKey);

  const safeName = sanitizeName(movie.name);
  const safeYear = sanitizeYear(movie.year);
  const safePoster = sanitizePosterUrl(posterUrl);

  const movieRef = doc(firestore, 'movie_stats', slug);
  const moviePromise = runTransaction(firestore, async (tx) => {
    const snap = await tx.get(movieRef);
    if (!snap.exists()) {
      tx.set(movieRef, {
        slug,
        name: safeName,
        year: safeYear,
        posterUrl: safePoster,
        views: 1,
        updatedAt: serverTimestamp(),
      });
    } else {
      const data = snap.data() as Partial<TopMovieStat>;
      const current = typeof data.views === 'number' ? data.views : 0;
      tx.update(movieRef, {
        views: current + 1,
        updatedAt: serverTimestamp(),
      });
    }
  }).catch((error) => {
    reportAnalyticsError(error, OperationType.WRITE, `movie_stats/${slug}`);
  });

  await Promise.all([
    moviePromise,
    incrementOverviewCounter('totalMovieViews'),
    incrementDailyCounter(today, 'movieViews'),
  ]);
}

/**
 * Subscribes to live overview, today counters, and top 8 most-watched movies.
 * Call only while the stats panel is open so idle viewers burn zero read units.
 */
export function subscribeToLiveStats(
  onUpdate: (next: LiveStatsState) => void,
  onError: (msg: string) => void
): () => void {
  const firestore = getDb();
  if (!firestore) {
    onError('Thiết bị không hỗ trợ đồng bộ thống kê.');
    return () => {};
  }
  const todayKey = getDateKey(0);
  const state: LiveStatsState = {
    overview: { totalVisits: 0, totalMovieViews: 0 },
    today: { date: todayKey, visits: 0, movieViews: 0 },
    topMovies: [],
  };

  const emit = () => {
    onUpdate({
      overview: { ...state.overview },
      today: { ...state.today },
      topMovies: state.topMovies.slice(),
    });
  };

  const unsubOverview = onSnapshot(
    doc(firestore, 'site_stats', 'overview'),
    (snap) => {
      if (snap.exists()) {
        const d = snap.data() as Partial<SiteOverviewData>;
        state.overview = {
          totalVisits: typeof d.totalVisits === 'number' ? d.totalVisits : 0,
          totalMovieViews: typeof d.totalMovieViews === 'number' ? d.totalMovieViews : 0,
        };
      }
      emit();
    },
    (error) => {
      reportAnalyticsError(error, OperationType.GET, 'site_stats/overview');
      onError('Không thể đọc thống kê tổng quan. Kiểm tra kết nối mạng hoặc quyền truy cập.');
    }
  );

  const unsubToday = onSnapshot(
    doc(firestore, 'daily_stats', todayKey),
    (snap) => {
      if (snap.exists()) {
        const d = snap.data() as Partial<DailyStatData>;
        state.today = {
          date: todayKey,
          visits: typeof d.visits === 'number' ? d.visits : 0,
          movieViews: typeof d.movieViews === 'number' ? d.movieViews : 0,
        };
      } else {
        state.today = { date: todayKey, visits: 0, movieViews: 0 };
      }
      emit();
    },
    (error) => {
      reportAnalyticsError(error, OperationType.GET, `daily_stats/${todayKey}`);
      onError('Không thể đọc thống kê hôm nay.');
    }
  );

  const topQuery = query(
    collection(firestore, 'movie_stats'),
    where('views', '>=', 1),
    orderBy('views', 'desc'),
    limit(8)
  );

  const unsubTop = onSnapshot(
    topQuery,
    (snapshot) => {
      state.topMovies = snapshot.docs.map((docSnap) => {
        const d = docSnap.data() as Partial<TopMovieStat>;
        return {
          slug: typeof d.slug === 'string' ? d.slug : docSnap.id,
          name: typeof d.name === 'string' ? d.name : docSnap.id,
          year: typeof d.year === 'string' ? d.year : '',
          posterUrl: typeof d.posterUrl === 'string' ? d.posterUrl : '',
          views: typeof d.views === 'number' ? d.views : 0,
        };
      });
      emit();
    },
    (error) => {
      reportAnalyticsError(error, OperationType.LIST, 'movie_stats');
      onError('Không thể tải bảng xếp hạng phim xem nhiều.');
    }
  );

  return () => {
    unsubOverview();
    unsubToday();
    unsubTop();
  };
}

/**
 * Fetches the last 7 daily_stats documents in parallel using direct getDoc (no collection list needed).
 */
export async function fetchLast7DaysStats(): Promise<DailyStatData[]> {
  const keys: string[] = [];
  for (let i = 6; i >= 0; i--) {
    keys.push(getDateKey(-i));
  }
  const firestore = getDb();
  if (!firestore) {
    return keys.map((date) => ({ date, visits: 0, movieViews: 0 }));
  }

  const results = await Promise.all(
    keys.map(async (dateKey) => {
      try {
        const snap = await getDoc(doc(firestore, 'daily_stats', dateKey));
        if (snap.exists()) {
          const d = snap.data() as Partial<DailyStatData>;
          return {
            date: dateKey,
            visits: typeof d.visits === 'number' ? d.visits : 0,
            movieViews: typeof d.movieViews === 'number' ? d.movieViews : 0,
          };
        }
        return { date: dateKey, visits: 0, movieViews: 0 };
      } catch (error) {
        reportAnalyticsError(error, OperationType.GET, `daily_stats/${dateKey}`);
        return { date: dateKey, visits: 0, movieViews: 0 };
      }
    })
  );

  return results;
}
