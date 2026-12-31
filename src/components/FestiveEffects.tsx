import { Snowflake, Sparkles, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FestiveThemeMode } from '../types/movie';

export type ActiveFestiveTheme = 'noel' | 'newyear2027' | 'off';

/**
 * Detects Smart TV & legacy projector browsers (Samsung Tizen, LG WebOS, Android TV, etc.)
 * where heavy full-screen CSS animations, box-shadows, and 1s timers can starve the GPU/compositor.
 */
export function isSmartTvBrowser(): boolean {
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
  // Samsung Internet on Tizen TV in "Desktop mode" often sends X11; Linux + SamsungBrowser
  if (/X11;\s*Linux/i.test(ua) && /SamsungBrowser/i.test(ua)) {
    return true;
  }
  return false;
}

/**
 * Resolves the effective seasonal theme based on user preference and current calendar date.
 * - On Smart TVs / Projectors, 'auto' stays 'off' so 100% of GPU/RAM goes to loading & playback.
 * - On Desktop & Mobile: Dec 10 – Dec 31 = Noel; Jan 01 – Jan 31 = New Year 2027.
 */
export function resolveActiveFestiveTheme(mode: FestiveThemeMode): ActiveFestiveTheme {
  if (mode === 'off') return 'off';
  if (mode === 'noel') return 'noel';
  if (mode === 'newyear2027') return 'newyear2027';

  if (isSmartTvBrowser()) return 'off';

  const now = new Date();
  const month = now.getMonth() + 1; // 1..12
  const day = now.getDate();

  if (month === 12 && day >= 10 && day <= 31) return 'noel';
  if (month === 1 && day >= 1 && day <= 31) return 'newyear2027';
  return 'off';
}

interface FlakeSpec {
  left: number;
  size: number;
  duration: number;
  delay: number;
  opacity: number;
  kind: 'dot' | 'crystal' | 'diamond' | 'bar';
  color: string;
  desktopOnly: boolean;
}

const NOEL_FLAKES: FlakeSpec[] = [
  { left: 5, size: 6, duration: 11, delay: -2, opacity: 0.72, kind: 'dot', color: '#FFFFFF', desktopOnly: false },
  { left: 14, size: 12, duration: 15, delay: -7, opacity: 0.65, kind: 'crystal', color: '#E0F2FE', desktopOnly: false },
  { left: 24, size: 6, duration: 13, delay: -9, opacity: 0.75, kind: 'dot', color: '#FFFFFF', desktopOnly: false },
  { left: 34, size: 5, duration: 10, delay: -6, opacity: 0.68, kind: 'dot', color: '#FFFFFF', desktopOnly: true },
  { left: 43, size: 12, duration: 16, delay: -11, opacity: 0.58, kind: 'crystal', color: '#E0F2FE', desktopOnly: false },
  { left: 52, size: 7, duration: 12.5, delay: -8, opacity: 0.7, kind: 'dot', color: '#FFFFFF', desktopOnly: false },
  { left: 62, size: 5, duration: 9.8, delay: -5, opacity: 0.66, kind: 'dot', color: '#FFFFFF', desktopOnly: true },
  { left: 72, size: 12, duration: 15.5, delay: -10, opacity: 0.6, kind: 'crystal', color: '#E0F2FE', desktopOnly: false },
  { left: 82, size: 7, duration: 12.8, delay: -7.5, opacity: 0.74, kind: 'dot', color: '#FFFFFF', desktopOnly: false },
  { left: 91, size: 6, duration: 11.2, delay: -4, opacity: 0.72, kind: 'dot', color: '#FFFFFF', desktopOnly: true },
];

const NEWYEAR_SPARKLES: FlakeSpec[] = [
  { left: 6, size: 7, duration: 11, delay: -1, opacity: 0.82, kind: 'diamond', color: '#FACC15', desktopOnly: false },
  { left: 16, size: 8, duration: 13, delay: -6, opacity: 0.72, kind: 'bar', color: '#EF4444', desktopOnly: false },
  { left: 28, size: 7, duration: 14, delay: -8, opacity: 0.78, kind: 'diamond', color: '#F59E0B', desktopOnly: false },
  { left: 40, size: 6, duration: 15, delay: -10, opacity: 0.74, kind: 'diamond', color: '#FFFFFF', desktopOnly: true },
  { left: 51, size: 7, duration: 13.5, delay: -7, opacity: 0.84, kind: 'diamond', color: '#FACC15', desktopOnly: false },
  { left: 63, size: 8, duration: 12.2, delay: -5, opacity: 0.72, kind: 'bar', color: '#EF4444', desktopOnly: true },
  { left: 74, size: 7, duration: 12.8, delay: -6.5, opacity: 0.82, kind: 'diamond', color: '#FACC15', desktopOnly: false },
  { left: 86, size: 8, duration: 13.8, delay: -8.5, opacity: 0.76, kind: 'bar', color: '#FDE047', desktopOnly: false },
  { left: 94, size: 7, duration: 10.4, delay: -4.4, opacity: 0.8, kind: 'diamond', color: '#FACC15', desktopOnly: true },
];

export function FestiveSnowOverlay({ theme }: { theme: ActiveFestiveTheme }) {
  // Never mount full-screen animated particle layers on Smart TVs/Projectors
  if (theme === 'off' || isSmartTvBrowser()) return null;

  const items = theme === 'noel' ? NOEL_FLAKES : NEWYEAR_SPARKLES;
  const cls = theme === 'noel' ? 'kk-flake' : 'kk-confetti';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20 overflow-hidden"
    >
      {items.map((item, idx) => {
        const animStyle = {
          left: `${item.left}%`,
          animationDuration: `${item.duration}s`,
          animationDelay: `${item.delay}s`,
          opacity: item.opacity,
        };

        if (item.kind === 'crystal') {
          return (
            <span
              key={idx}
              className={`${cls} select-none ${item.desktopOnly ? 'hidden md:block' : ''}`}
              style={{
                ...animStyle,
                color: item.color,
                fontSize: `${item.size}px`,
                lineHeight: 1,
              }}
            >
              ❄
            </span>
          );
        }

        if (item.kind === 'diamond') {
          return (
            <span
              key={idx}
              className={`${cls} block ${item.desktopOnly ? 'hidden md:block' : ''}`}
              style={{
                ...animStyle,
                width: `${item.size}px`,
                height: `${item.size}px`,
                backgroundColor: item.color,
                borderRadius: '1px',
              }}
            />
          );
        }

        if (item.kind === 'bar') {
          return (
            <span
              key={idx}
              className={`${cls} block ${item.desktopOnly ? 'hidden md:block' : ''}`}
              style={{
                ...animStyle,
                width: `${Math.max(3, Math.round(item.size * 0.45))}px`,
                height: `${item.size + 4}px`,
                backgroundColor: item.color,
                borderRadius: '2px',
              }}
            />
          );
        }

        return (
          <span
            key={idx}
            className={`${cls} block rounded-full ${item.desktopOnly ? 'hidden md:block' : ''}`}
            style={{
              ...animStyle,
              width: `${item.size}px`,
              height: `${item.size}px`,
              backgroundColor: item.color,
            }}
          />
        );
      })}
    </div>
  );
}

const NOEL_BULB_COLORS = ['#EF4444', '#FACC15', '#22C55E', '#F8FAFC', '#F59E0B'];
const NEWYEAR_BULB_COLORS = ['#FACC15', '#FEF08A', '#EF4444', '#F59E0B', '#FFFFFF'];

/**
 * Slim string lights draped subtly along the bottom edge of the sticky header.
 * Static (non-animated) on Smart TVs to avoid GPU compositor overload.
 */
export function HolidayStringLights({ theme }: { theme: ActiveFestiveTheme }) {
  if (theme === 'off') return null;

  const isTv = isSmartTvBrowser();
  const palette = theme === 'noel' ? NOEL_BULB_COLORS : NEWYEAR_BULB_COLORS;
  const count = isTv ? 14 : 20;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute left-0 right-0 -bottom-[6px] flex items-center justify-between overflow-hidden px-3"
    >
      {Array.from({ length: count }).map((_, i) => {
        const color = palette[i % palette.length];
        const delay = (i * 0.37) % 3;
        const duration = 2.4 + (i % 3) * 0.65;
        return (
          <span
            key={i}
            className={`${isTv ? '' : 'kk-bulb '}flex flex-col items-center shrink-0 ${
              i % 2 === 1 ? 'hidden sm:flex' : 'flex'
            }`}
            style={
              isTv
                ? undefined
                : {
                    animationDuration: `${duration}s`,
                    animationDelay: `${delay}s`,
                  }
            }
          >
            <span className="h-[3px] w-[4px] rounded-t-[1px] bg-[#2B303D]" />
            <span
              className="h-[6px] w-[6px] rounded-full"
              style={{
                backgroundColor: color,
              }}
            />
          </span>
        );
      })}
    </div>
  );
}

/**
 * Small tasteful SVG accent placed on the corner of the KKPhim brand icon.
 */
export function FestiveWordmarkAccent({ theme }: { theme: ActiveFestiveTheme }) {
  if (theme === 'off') return null;

  if (theme === 'noel') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 28 24"
        className="pointer-events-none absolute -top-[10px] -left-[8px] h-5 w-6 -rotate-12 drop-shadow-md"
      >
        <path
          d="M4 17 C6 7, 15 3, 24 8 C20 9, 18 12, 18 16 Z"
          fill="#DC2626"
        />
        <rect x="2" y="15" width="18" height="4.5" rx="2.2" fill="#F8FAFC" />
        <circle cx="24" cy="9.5" r="3" fill="#FFFFFF" />
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="pointer-events-none absolute -top-[8px] -right-[8px] h-4 w-4 drop-shadow-md"
    >
      <path
        d="M12 1 L14.6 9.4 L23 12 L14.6 14.6 L12 23 L9.4 14.6 L1 12 L9.4 9.4 Z"
        fill="#FACC15"
      />
    </svg>
  );
}

interface FireworkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

/**
 * Lightweight on-demand Canvas fireworks burst.
 * Stops its animation loop cleanly once particles fade out (0% idle CPU on projectors).
 */
export function FestiveFireworksCanvas({
  burstNonce,
  active,
}: {
  burstNonce: number;
  active: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!active || burstNonce <= 0) return;

    try {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return;
      }
    } catch {
      // Ignore legacy matchMedia issues
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const palettes = [
      ['#FACC15', '#FEF08A', '#F59E0B', '#FFFFFF'],
      ['#EF4444', '#FACC15', '#FCA5A5', '#FFFFFF'],
      ['#22C55E', '#FACC15', '#86EFAC', '#FEF3C7'],
      ['#F59E0B', '#FDE047', '#EF4444', '#FFFFFF'],
    ];

    const particles: FireworkParticle[] = [];

    const spawnBurst = (cx: number, cy: number, paletteIdx: number) => {
      const colors = palettes[paletteIdx % palettes.length];
      const count = 26;
      for (let i = 0; i < count; i++) {
        if (particles.length >= 160) break;
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.22;
        const speed = 1.8 + Math.random() * 4.2;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.6,
          life: 0,
          maxLife: 58 + Math.floor(Math.random() * 34),
          color: colors[i % colors.length],
          size: 2.2 + Math.random() * 2.2,
        });
      }
    };

    const timers: number[] = [];
    const launchSchedule = [
      { delay: 0, xRatio: 0.25, yRatio: 0.28 },
      { delay: 260, xRatio: 0.72, yRatio: 0.24 },
      { delay: 560, xRatio: 0.5, yRatio: 0.22 },
      { delay: 980, xRatio: 0.34, yRatio: 0.34 },
      { delay: 1320, xRatio: 0.68, yRatio: 0.32 },
    ];

    launchSchedule.forEach((shot, idx) => {
      const id = window.setTimeout(() => {
        spawnBurst(width * shot.xRatio, height * shot.yRatio, idx);
      }, shot.delay);
      timers.push(id);
    });

    let rafId = 0;
    let alive = true;
    const startTime = Date.now();

    const frame = () => {
      if (!alive) return;
      ctx.clearRect(0, 0, width, height);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += 1;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        p.vy += 0.055;
        p.vx *= 0.985;
        p.vy *= 0.985;
        p.x += p.vx;
        p.y += p.vy;

        const alpha = 1 - p.life / p.maxLife;
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.65 + 0.35 * alpha), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;

      if (particles.length > 0 || Date.now() - startTime < 1600) {
        rafId = window.requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      alive = false;
      timers.forEach((id) => window.clearTimeout(id));
      if (rafId) window.cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, width, height);
      window.removeEventListener('resize', handleResize);
    };
  }, [burstNonce, active]);

  if (!active || burstNonce <= 0) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40"
    />
  );
}

interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  arrived: boolean;
}

function getCountdownTo2027(): CountdownParts {
  const target = new Date('2027-01-01T00:00:00').getTime();
  const diff = target - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, arrived: true };
  }
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return { days, hours, minutes, seconds, arrived: false };
}

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

interface FestiveGreetingStripProps {
  theme: ActiveFestiveTheme;
  onToggleTheme: () => void;
  onLaunchFireworks: () => void;
  onDismiss: () => void;
}

/**
 * Slim, non-sticky seasonal strip matching the cinema dark aesthetic with live 2027 countdown.
 * Uses classic margins (zero flex gap) for full Chromium 57+ projector compatibility.
 */
export function FestiveGreetingStrip({
  theme,
  onToggleTheme,
  onLaunchFireworks,
  onDismiss,
}: FestiveGreetingStripProps) {
  const [countdown, setCountdown] = useState<CountdownParts>(() => getCountdownTo2027());

  useEffect(() => {
    if (theme === 'off') return;
    const intervalMs = isSmartTvBrowser() ? 60000 : 1000;
    const timer = window.setInterval(() => {
      setCountdown(getCountdownTo2027());
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [theme]);

  const greetingText = useMemo(() => {
    if (theme === 'noel') {
      return {
        title: 'Giáng sinh an lành 2026',
        sub: countdown.arrived
          ? 'Chúc Mừng Năm Mới 2027 — An khang thịnh vượng'
          : 'Đếm ngược Năm Mới 2027',
      };
    }
    return {
      title: 'Chúc Mừng Năm Mới 2027',
      sub: countdown.arrived
        ? 'An khang thịnh vượng · Vạn sự như ý'
        : 'Đón giao thừa 2027 còn',
    };
  }, [theme, countdown.arrived]);

  if (theme === 'off') return null;

  const isNoel = theme === 'noel';

  return (
    <div
      className={`mb-4 flex flex-wrap items-center justify-between rounded-xl border px-4 py-2.5 ${
        isNoel
          ? 'border-[#2D3B32] bg-[#101815]'
          : 'border-[#4A3B14] bg-[#1A160B]'
      }`}
    >
      <div className="my-1 mr-4 flex flex-wrap items-center">
        {isNoel ? (
          <Snowflake className="mr-2.5 h-4 w-4 shrink-0 text-[#BAE6FD]" />
        ) : (
          <Sparkles className="mr-2.5 h-4 w-4 shrink-0 text-[#FACC15]" />
        )}
        <span
          className={`mr-3 font-[var(--font-display)] text-sm font-bold whitespace-nowrap ${
            isNoel ? 'text-[#F4F5F7]' : 'text-[#FACC15]'
          }`}
        >
          {greetingText.title}
        </span>
        <span className="mr-2 text-xs text-zinc-400 whitespace-nowrap">
          {greetingText.sub}
        </span>
        {!countdown.arrived && (
          <span className="font-mono text-xs font-semibold tabular-nums text-zinc-100 whitespace-nowrap">
            {countdown.days} ngày · {pad2(countdown.hours)}:{pad2(countdown.minutes)}:
            {pad2(countdown.seconds)}
          </span>
        )}
      </div>

      <div className="my-1 flex flex-wrap items-center">
        <button
          type="button"
          data-tv-focus="true"
          onClick={onLaunchFireworks}
          className="mr-2 flex h-8 items-center rounded-lg border border-[#FACC15]/50 bg-[#251E0E] px-3 text-xs font-semibold text-[#FACC15] transition-colors hover:bg-[#332912] whitespace-nowrap shrink-0"
        >
          <Sparkles className="mr-1.5 h-3.5 w-3.5" />
          <span>Bắn pháo hoa</span>
        </button>

        <button
          type="button"
          data-tv-focus="true"
          onClick={onToggleTheme}
          className="mr-2 flex h-8 items-center rounded-lg border border-[#2A2F3E] bg-[#161923] px-3 text-xs font-medium text-zinc-200 transition-colors hover:bg-[#1F2432] whitespace-nowrap shrink-0"
        >
          <span>{isNoel ? 'Chế độ Năm mới 2027' : 'Chế độ Noel'}</span>
        </button>

        <button
          type="button"
          data-tv-focus="true"
          onClick={onDismiss}
          aria-label="Ẩn thanh lễ hội"
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#2A2F3E] bg-[#161923] text-zinc-400 transition-colors hover:bg-[#1F2432] hover:text-white shrink-0"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
