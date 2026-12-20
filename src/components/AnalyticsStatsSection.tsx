import { BarChart3, Eye, Film, Flame, Play, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  DailyStatData,
  LiveStatsState,
  fetchLast7DaysStats,
  formatShortDate,
  getDateKey,
  subscribeToLiveStats,
} from '../services/analytics';

interface AnalyticsStatsSectionProps {
  onSelectMovie?: (slug: string) => void;
}

function formatNumber(val: number): string {
  try {
    return val.toLocaleString('vi-VN');
  } catch {
    return String(val);
  }
}

export function AnalyticsStatsSection({ onSelectMovie }: AnalyticsStatsSectionProps) {
  const [live, setLive] = useState<LiveStatsState>({
    overview: { totalVisits: 0, totalMovieViews: 0 },
    today: { date: getDateKey(0), visits: 0, movieViews: 0 },
    topMovies: [],
  });
  const [last7Days, setLast7Days] = useState<DailyStatData[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing7d, setRefreshing7d] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const load7Days = useCallback(async () => {
    setRefreshing7d(true);
    const list = await fetchLast7DaysStats();
    setLast7Days(list);
    setRefreshing7d(false);
  }, []);

  useEffect(() => {
    setErrorMsg(null);
    const unsubscribe = subscribeToLiveStats(
      (next) => {
        setLive(next);
        setLoading(false);
      },
      (msg) => {
        setErrorMsg(msg);
        setLoading(false);
      }
    );

    void load7Days();

    return () => {
      unsubscribe();
    };
  }, [load7Days]);

  const maxDayTotal = last7Days.reduce((acc, d) => {
    const sum = d.visits + d.movieViews;
    return sum > acc ? sum : acc;
  }, 1);

  return (
    <section className="border-t border-[#232735] pt-6">
      <div className="mb-3 flex flex-wrap items-center justify-between">
        <div className="mb-2 mr-4 flex items-center">
          <BarChart3 className="mr-2 h-4 w-4 text-[#FACC15]" />
          <h3 className="font-[var(--font-display)] text-base font-semibold text-[#F4F5F7]">
            Thống kê lượt xem thời gian thực
          </h3>
        </div>

        <button
          type="button"
          data-tv-focus="true"
          disabled={refreshing7d}
          onClick={() => void load7Days()}
          className="mb-2 flex h-9 items-center rounded-lg border border-[#2A2F3E] bg-[#191C26] px-3.5 text-xs font-medium text-zinc-200 hover:bg-[#232735] disabled:opacity-50 whitespace-nowrap"
        >
          <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${refreshing7d ? 'animate-spin' : ''}`} />
          <span>Làm mới 7 ngày</span>
        </button>
      </div>

      {errorMsg && (
        <div className="mb-3 rounded-xl border border-amber-700/60 bg-[#241B0E] px-4 py-3 text-xs text-amber-100">
          {errorMsg}
        </div>
      )}

      {/* 4 Live KPI Cards */}
      <div className="-mx-1.5 flex flex-wrap">
        <div className="mb-3 w-1/2 px-1.5 md:w-1/4">
          <div className="rounded-xl border border-[#262B3A] bg-[#171A23] p-3.5">
            <div className="flex items-center text-xs text-zinc-400">
              <Eye className="mr-1.5 h-3.5 w-3.5 text-[#FACC15]" />
              <span>Tổng lượt truy cập</span>
            </div>
            <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-white">
              {loading ? '—' : formatNumber(live.overview.totalVisits)}
            </div>
          </div>
        </div>

        <div className="mb-3 w-1/2 px-1.5 md:w-1/4">
          <div className="rounded-xl border border-[#262B3A] bg-[#171A23] p-3.5">
            <div className="flex items-center text-xs text-zinc-400">
              <Eye className="mr-1.5 h-3.5 w-3.5 text-emerald-400" />
              <span>Truy cập hôm nay</span>
            </div>
            <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-emerald-300">
              {loading ? '—' : formatNumber(live.today.visits)}
            </div>
          </div>
        </div>

        <div className="mb-3 w-1/2 px-1.5 md:w-1/4">
          <div className="rounded-xl border border-[#262B3A] bg-[#171A23] p-3.5">
            <div className="flex items-center text-xs text-zinc-400">
              <Film className="mr-1.5 h-3.5 w-3.5 text-[#E50914]" />
              <span>Tổng lượt mở phim</span>
            </div>
            <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-white">
              {loading ? '—' : formatNumber(live.overview.totalMovieViews)}
            </div>
          </div>
        </div>

        <div className="mb-3 w-1/2 px-1.5 md:w-1/4">
          <div className="rounded-xl border border-[#262B3A] bg-[#171A23] p-3.5">
            <div className="flex items-center text-xs text-zinc-400">
              <Flame className="mr-1.5 h-3.5 w-3.5 text-amber-400" />
              <span>Xem phim hôm nay</span>
            </div>
            <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#FACC15]">
              {loading ? '—' : formatNumber(live.today.movieViews)}
            </div>
          </div>
        </div>
      </div>

      {/* 7-Day Activity Bar Chart */}
      {last7Days.length > 0 && (
        <div className="mb-4 rounded-xl border border-[#262B3A] bg-[#171A23] p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between text-xs">
            <span className="font-semibold text-zinc-200">Biểu đồ 7 ngày gần đây</span>
            <div className="flex items-center text-[11px] text-zinc-400">
              <span className="mr-3 inline-flex items-center">
                <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm bg-[#FACC15]" />
                Truy cập
              </span>
              <span className="inline-flex items-center">
                <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm bg-[#E50914]" />
                Mở phim
              </span>
            </div>
          </div>

          <div className="-mx-1 flex items-end pt-2">
            {last7Days.map((day) => {
              const visitPct = Math.round((day.visits / maxDayTotal) * 100);
              const viewPct = Math.round((day.movieViews / maxDayTotal) * 100);
              const total = day.visits + day.movieViews;
              return (
                <div key={day.date} className="w-[14.285%] px-1 text-center">
                  <div className="mb-1 font-mono text-[10px] tabular-nums text-zinc-400">
                    {total > 0 ? total : '0'}
                  </div>
                  <div className="flex h-20 items-end justify-center rounded-t bg-[#11141C] px-1 pt-2">
                    <div
                      title={`Truy cập: ${day.visits}`}
                      className="mr-0.5 w-1/2 rounded-t bg-[#FACC15] transition-all"
                      style={{ height: `${day.visits > 0 ? Math.max(8, visitPct) : 2}%` }}
                    />
                    <div
                      title={`Mở phim: ${day.movieViews}`}
                      className="w-1/2 rounded-t bg-[#E50914] transition-all"
                      style={{ height: `${day.movieViews > 0 ? Math.max(8, viewPct) : 2}%` }}
                    />
                  </div>
                  <div className="mt-1.5 font-mono text-[10px] tabular-nums text-zinc-400">
                    {formatShortDate(day.date)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Top Most-Watched Movies */}
      <div className="rounded-xl border border-[#262B3A] bg-[#171A23] p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-xs font-semibold text-zinc-200">
            Top phim được mở xem nhiều nhất
          </span>
          <span className="text-[11px] text-zinc-500">Cập nhật trực tiếp</span>
        </div>

        {loading ? (
          <p className="py-4 text-center text-xs text-zinc-400">Đang tải dữ liệu thống kê...</p>
        ) : live.topMovies.length === 0 ? (
          <p className="py-4 text-center text-xs text-zinc-400">
            Chưa có lượt mở phim nào được ghi nhận. Khi bạn hoặc người xem mở phim, bảng xếp hạng sẽ tự động cập nhật tại đây.
          </p>
        ) : (
          <div className="divide-y divide-[#202432]">
            {live.topMovies.map((item, idx) => (
              <div
                key={item.slug}
                className="flex items-center justify-between py-2.5"
              >
                <div className="flex min-w-0 flex-1 items-center pr-3">
                  <span
                    className={`mr-3 flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-xs font-bold tabular-nums ${
                      idx === 0
                        ? 'bg-[#FACC15] text-black'
                        : idx === 1
                        ? 'bg-zinc-200 text-black'
                        : idx === 2
                        ? 'bg-amber-700 text-white'
                        : 'bg-[#232735] text-zinc-300'
                    }`}
                  >
                    {idx + 1}
                  </span>

                  {item.posterUrl ? (
                    <img
                      src={item.posterUrl}
                      alt=""
                      aria-hidden="true"
                      referrerPolicy="no-referrer"
                      className="mr-3 h-10 w-7 shrink-0 rounded object-cover bg-[#10131A]"
                    />
                  ) : (
                    <span className="mr-3 flex h-10 w-7 shrink-0 items-center justify-center rounded bg-[#232735] text-zinc-500">
                      <Film className="h-3.5 w-3.5" />
                    </span>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-[#F4F5F7]">
                      {item.name}
                    </div>
                    <div className="text-[11px] text-zinc-400">
                      {item.year ? `Năm ${item.year}` : 'KKPhim TV'}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center">
                  <span className="mr-3 font-mono text-xs font-semibold tabular-nums text-[#FACC15] whitespace-nowrap">
                    {formatNumber(item.views)} lượt
                  </span>
                  {onSelectMovie && (
                    <button
                      type="button"
                      data-tv-focus="true"
                      onClick={() => onSelectMovie(item.slug)}
                      aria-label={`Mở phim ${item.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#2E3445] bg-[#12141B] text-zinc-200 hover:bg-[#E50914] hover:border-[#E50914] hover:text-white"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <p className="mt-2 text-[11px] text-zinc-500">
        Mỗi phiên trình duyệt chỉ tính 1 lượt truy cập và 1 lượt mở cho mỗi phim trong ngày để số liệu chính xác, không bị tăng ảo khi tải lại trang.
      </p>
    </section>
  );
}
