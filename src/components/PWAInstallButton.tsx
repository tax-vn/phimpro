import {
  CheckCircle2,
  Copy,
  Download,
  Laptop,
  Share,
  Smartphone,
  Tv,
  Wifi,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { InstallOutcome } from '../hooks/usePWAInstall';

export interface PWAInstallState {
  isInstallable: boolean;
  isInstalled: boolean;
  isInstalling: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  isTVOrProjector: boolean;
  swReady: boolean;
  install: () => Promise<InstallOutcome>;
}

interface PWAInstallButtonProps {
  pwa: PWAInstallState;
  onOpenGuide: () => void;
  onToast?: (text: string, tone?: 'neutral' | 'success' | 'warning') => void;
  variant?: 'header' | 'settings';
}

export function PWAInstallButton({
  pwa,
  onOpenGuide,
  onToast,
  variant = 'header',
}: PWAInstallButtonProps) {
  const handleInstallClick = async () => {
    if (pwa.isInstallable) {
      const outcome = await pwa.install();
      if (outcome === 'accepted') {
        onToast?.('Đang cài đặt KKPhim TV ra màn hình chính...', 'success');
      } else if (outcome === 'unavailable') {
        onOpenGuide();
      }
      return;
    }
    onOpenGuide();
  };

  // Header variant: hides cleanly when already running as an installed standalone PWA
  if (variant === 'header') {
    if (pwa.isInstalled) return null;

    return (
      <button
        type="button"
        data-tv-focus="true"
        disabled={pwa.isInstalling}
        onClick={() => void handleInstallClick()}
        title={pwa.isInstallable ? 'Cài đặt KKPhim TV thành ứng dụng' : 'Hướng dẫn tải ứng dụng Web'}
        className={`mr-2.5 flex h-10 items-center rounded-lg border px-3.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 ${
          pwa.isInstallable
            ? 'border-[#FACC15]/70 bg-[#1B1910] text-[#FACC15] hover:bg-[#262214]'
            : 'border-[#2A2F3E] bg-[#141720] text-zinc-100 hover:bg-[#1E222E]'
        }`}
      >
        <Download className="mr-1.5 h-4 w-4 shrink-0" />
        <span>
          {pwa.isInstalling
            ? 'Đang cài...'
            : pwa.isInstallable
            ? 'Cài App'
            : pwa.isIOS
            ? 'Tải App iOS'
            : 'Tải App'}
        </span>
      </button>
    );
  }

  // Settings panel variant: full PWA status & install card
  return (
    <div className="rounded-xl border border-[#262B3A] bg-[#171A23] p-4">
      <div className="flex flex-wrap items-center justify-between">
        <div className="mb-3 mr-4 flex items-center">
          <img
            src="./icon-192.png"
            alt="KKPhim TV"
            width={44}
            height={44}
            className="mr-3.5 h-11 w-11 rounded-xl border border-white/10 object-cover shrink-0"
          />
          <div>
            <div className="flex flex-wrap items-center">
              <span className="mr-2 font-[var(--font-display)] text-sm font-bold text-[#F4F5F7]">
                KKPhim TV — Ứng dụng Web (PWA)
              </span>
              {pwa.isInstalled ? (
                <span className="inline-flex items-center rounded-md bg-emerald-900/70 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                  <CheckCircle2 className="mr-1 h-3 w-3" />
                  Đã cài đặt
                </span>
              ) : pwa.isInstallable ? (
                <span className="inline-flex items-center rounded-md bg-amber-900/60 px-2 py-0.5 text-[11px] font-semibold text-[#FACC15]">
                  Sẵn sàng cài 1 chạm
                </span>
              ) : null}
            </div>
            <p className="mt-1 text-xs text-zinc-400">
              {pwa.isInstalled
                ? 'Bạn đang mở KKPhim TV ở chế độ ứng dụng toàn màn hình không thanh địa chỉ.'
                : 'Cài ra màn hình chính để mở nhanh không thanh trình duyệt, lưu đệm giao diện & poster tức thì.'}
            </p>
          </div>
        </div>

        <div className="mb-1 flex flex-wrap items-center">
          {!pwa.isInstalled && pwa.isInstallable && (
            <button
              type="button"
              data-tv-focus="true"
              disabled={pwa.isInstalling}
              onClick={() => void handleInstallClick()}
              className="mr-2 mb-1 flex h-10 items-center rounded-lg bg-[#E50914] px-4 text-xs font-semibold text-white hover:bg-[#c80812] disabled:opacity-60 whitespace-nowrap"
            >
              <Download className="mr-1.5 h-4 w-4" />
              <span>{pwa.isInstalling ? 'Đang cài đặt...' : 'Cài đặt ngay (1 chạm)'}</span>
            </button>
          )}
          <button
            type="button"
            data-tv-focus="true"
            onClick={onOpenGuide}
            className="mb-1 flex h-10 items-center rounded-lg border border-[#2A2F3E] bg-[#191C26] px-4 text-xs font-medium text-zinc-200 hover:bg-[#232735] whitespace-nowrap"
          >
            <span>{pwa.isInstalled ? 'Xem thông tin PWA' : 'Hướng dẫn cài đặt'}</span>
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center border-t border-white/10 pt-3 text-[11px] text-zinc-400">
        <span className="mr-4 mb-1 inline-flex items-center">
          <Wifi className="mr-1.5 h-3.5 w-3.5 text-emerald-400" />
          <span>
            Bộ đệm Offline (Service Worker):{' '}
            <strong className="text-zinc-200">{pwa.swReady ? 'Đang hoạt động' : 'Sẵn sàng khi tải xong'}</strong>
          </span>
        </span>
        <span className="mb-1 inline-flex items-center">
          <Tv className="mr-1.5 h-3.5 w-3.5 text-[#FACC15]" />
          <span>Chế độ: Toàn màn hình độc lập (Standalone)</span>
        </span>
      </div>
    </div>
  );
}

type GuidePlatform = 'android' | 'ios' | 'desktop';

interface PWAInstallGuideModalProps {
  pwa: PWAInstallState;
  onClose: () => void;
  onToast?: (text: string, tone?: 'neutral' | 'success' | 'warning') => void;
}

export function PWAInstallGuideModal({
  pwa,
  onClose,
  onToast,
}: PWAInstallGuideModalProps) {
  const defaultTab: GuidePlatform = pwa.isIOS
    ? 'ios'
    : pwa.isAndroid || pwa.isTVOrProjector
    ? 'android'
    : 'desktop';

  const [tab, setTab] = useState<GuidePlatform>(defaultTab);
  const [copied, setCopied] = useState(false);
  const primaryActionRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    window.setTimeout(() => {
      primaryActionRef.current?.focus();
    }, 40);
  }, []);

  const handleNativeInstall = async () => {
    const outcome = await pwa.install();
    if (outcome === 'accepted') {
      onToast?.('Đã gửi lệnh cài đặt KKPhim TV ra màn hình chính!', 'success');
      onClose();
    } else if (outcome === 'dismissed') {
      onToast?.('Bạn có thể cài đặt lại bất cứ lúc nào từ nút Tải App.', 'neutral');
    }
  };

  const handleCopyUrl = () => {
    const url = window.location.href.split('#')[0];
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(url)
        .then(() => {
          setCopied(true);
          onToast?.('Đã sao chép đường dẫn KKPhim TV!', 'success');
          window.setTimeout(() => setCopied(false), 2500);
        })
        .catch(() => {
          onToast?.('Không thể tự sao chép, hãy copy trực tiếp từ thanh địa chỉ.', 'warning');
        });
    } else {
      onToast?.('Hãy sao chép đường dẫn trực tiếp từ thanh địa chỉ trình duyệt.', 'neutral');
    }
  };

  return (
    <div
      data-tv-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-4"
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#262B3A] bg-[#12141B] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#232735] px-6 py-4">
          <div className="flex items-center">
            <img
              src="./icon-192.png"
              alt="KKPhim TV"
              width={44}
              height={44}
              className="mr-3.5 h-11 w-11 rounded-xl border border-white/10 object-cover shrink-0"
            />
            <div>
              <h2 className="font-[var(--font-display)] text-lg font-bold text-[#F4F5F7]">
                Cài đặt KKPhim TV thành Ứng dụng
              </h2>
              <p className="mt-0.5 text-xs text-zinc-400">
                Mở toàn màn hình không thanh địa chỉ · Biểu tượng riêng · Tải siêu nhanh
              </p>
            </div>
          </div>
          <button
            type="button"
            data-tv-focus="true"
            onClick={onClose}
            aria-label="Đóng hướng dẫn cài đặt"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#2A2F3E] bg-[#191C26] text-zinc-200 hover:bg-[#232735] shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-6">
          {/* Direct 1-click install banner if available */}
          {pwa.isInstallable && !pwa.isInstalled && (
            <div className="mb-5 flex flex-wrap items-center justify-between rounded-xl border border-[#FACC15]/50 bg-[#1B1910] p-4">
              <div className="mb-2 mr-4">
                <div className="text-sm font-bold text-[#FACC15]">
                  Thiết bị hỗ trợ cài đặt trực tiếp 1 chạm
                </div>
                <div className="mt-0.5 text-xs text-zinc-300">
                  Nhấn nút bên cạnh để thêm KKPhim TV ngay vào màn hình chính.
                </div>
              </div>
              <button
                ref={primaryActionRef}
                type="button"
                data-tv-focus="true"
                disabled={pwa.isInstalling}
                onClick={() => void handleNativeInstall()}
                className="flex h-10 items-center rounded-lg bg-[#E50914] px-5 text-sm font-semibold text-white hover:bg-[#c80812] disabled:opacity-60 whitespace-nowrap"
              >
                <Download className="mr-2 h-4 w-4" />
                <span>{pwa.isInstalling ? 'Đang cài đặt...' : 'Cài đặt ngay'}</span>
              </button>
            </div>
          )}

          {pwa.isInstalled && (
            <div className="mb-5 flex items-center rounded-xl border border-emerald-700/60 bg-[#102018] p-4 text-sm text-emerald-100">
              <CheckCircle2 className="mr-3 h-5 w-5 text-emerald-400 shrink-0" />
              <span>
                KKPhim TV đã được cài đặt và đang chạy ở chế độ Ứng dụng độc lập (Standalone).
              </span>
            </div>
          )}

          {/* Platform selector tabs */}
          <div className="mb-5 flex flex-wrap items-center border-b border-[#232735] pb-3">
            <button
              ref={!pwa.isInstallable ? primaryActionRef : undefined}
              type="button"
              data-tv-focus="true"
              onClick={() => setTab('android')}
              className={`mr-2 mb-2 flex h-10 items-center rounded-lg border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === 'android'
                  ? 'border-[#E50914] bg-[#E50914] text-white'
                  : 'border-[#262B3A] bg-[#171A23] text-zinc-300 hover:bg-[#1E222E]'
              }`}
            >
              <Tv className="mr-1.5 h-4 w-4" />
              <span>Android / Máy chiếu / TV</span>
            </button>

            <button
              type="button"
              data-tv-focus="true"
              onClick={() => setTab('ios')}
              className={`mr-2 mb-2 flex h-10 items-center rounded-lg border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === 'ios'
                  ? 'border-[#E50914] bg-[#E50914] text-white'
                  : 'border-[#262B3A] bg-[#171A23] text-zinc-300 hover:bg-[#1E222E]'
              }`}
            >
              <Smartphone className="mr-1.5 h-4 w-4" />
              <span>iPhone / iPad (iOS)</span>
            </button>

            <button
              type="button"
              data-tv-focus="true"
              onClick={() => setTab('desktop')}
              className={`mb-2 flex h-10 items-center rounded-lg border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === 'desktop'
                  ? 'border-[#E50914] bg-[#E50914] text-white'
                  : 'border-[#262B3A] bg-[#171A23] text-zinc-300 hover:bg-[#1E222E]'
              }`}
            >
              <Laptop className="mr-1.5 h-4 w-4" />
              <span>Máy tính (Chrome / Edge)</span>
            </button>
          </div>

          {/* Step-by-step instructions */}
          {tab === 'android' && (
            <div className="space-y-3">
              <div className="rounded-xl border border-[#232735] bg-[#171A23] p-4">
                <div className="flex items-start">
                  <span className="mr-3 flex h-7 w-7 items-center justify-center rounded-full bg-[#E50914] font-mono text-xs font-bold text-white shrink-0">
                    1
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-white">
                      Mở KKPhim TV bằng Chrome hoặc trình duyệt TV
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                      Trên điện thoại Android hoặc máy chiếu Android, nên dùng Google Chrome để hỗ trợ đầy đủ chế độ toàn màn hình và biểu tượng App.
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#232735] bg-[#171A23] p-4">
                <div className="flex items-start">
                  <span className="mr-3 flex h-7 w-7 items-center justify-center rounded-full bg-[#E50914] font-mono text-xs font-bold text-white shrink-0">
                    2
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-white">
                      Nhấn biểu tượng Menu <span className="rounded bg-[#252A38] px-1.5 py-0.5 font-mono text-[#FACC15]">⋮</span> ở góc trên phải trình duyệt
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                      Chọn <strong className="text-zinc-200">Cài đặt ứng dụng</strong> (Install app) hoặc <strong className="text-zinc-200">Thêm vào màn hình chính</strong> (Add to Home screen).
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#232735] bg-[#171A23] p-4">
                <div className="flex items-start">
                  <span className="mr-3 flex h-7 w-7 items-center justify-center rounded-full bg-[#E50914] font-mono text-xs font-bold text-white shrink-0">
                    3
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-white">
                      Nhấn &ldquo;Cài đặt&rdquo; để hoàn tất
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                      Biểu tượng <strong className="text-zinc-200">KKPhim TV</strong> sẽ xuất hiện ngoài màn hình chính. Lần sau mở trực tiếp không còn thanh địa chỉ, tối đa diện tích chiếu phim.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'ios' && (
            <div className="space-y-3">
              <div className="rounded-xl border border-[#232735] bg-[#171A23] p-4">
                <div className="flex items-start">
                  <span className="mr-3 flex h-7 w-7 items-center justify-center rounded-full bg-[#E50914] font-mono text-xs font-bold text-white shrink-0">
                    1
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-white">
                      Mở trang này bằng trình duyệt Safari
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                      Trên iPhone/iPad, tính năng thêm ứng dụng ra màn hình chính hoạt động ổn định nhất trên Safari.
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#232735] bg-[#171A23] p-4">
                <div className="flex items-start">
                  <span className="mr-3 flex h-7 w-7 items-center justify-center rounded-full bg-[#E50914] font-mono text-xs font-bold text-white shrink-0">
                    2
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center text-sm font-semibold text-white">
                      <span className="mr-1.5">Nhấn nút Chia sẻ</span>
                      <span className="inline-flex items-center rounded bg-[#252A38] px-1.5 py-0.5 text-xs text-[#FACC15]">
                        <Share className="mr-1 h-3.5 w-3.5" />
                        Share
                      </span>
                      <span className="ml-1.5">ở cạnh dưới Safari</span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                      Vuốt lên trong menu chia sẻ và chọn <strong className="text-zinc-200">Thêm vào MH chính</strong> (Add to Home Screen).
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#232735] bg-[#171A23] p-4">
                <div className="flex items-start">
                  <span className="mr-3 flex h-7 w-7 items-center justify-center rounded-full bg-[#E50914] font-mono text-xs font-bold text-white shrink-0">
                    3
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-white">
                      Nhấn &ldquo;Thêm&rdquo; ở góc trên bên phải
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                      Ứng dụng KKPhim TV sẽ xuất hiện cùng icon riêng trên màn hình chính iPhone/iPad của bạn.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'desktop' && (
            <div className="space-y-3">
              <div className="rounded-xl border border-[#232735] bg-[#171A23] p-4">
                <div className="flex items-start">
                  <span className="mr-3 flex h-7 w-7 items-center justify-center rounded-full bg-[#E50914] font-mono text-xs font-bold text-white shrink-0">
                    1
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-white">
                      Nhìn bên phải thanh địa chỉ Chrome hoặc Edge
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                      Nhấn vào biểu tượng <strong className="text-[#FACC15]">Cài đặt KKPhim TV</strong> (biểu tượng màn hình có mũi tên tải xuống) ở góc phải thanh URL.
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#232735] bg-[#171A23] p-4">
                <div className="flex items-start">
                  <span className="mr-3 flex h-7 w-7 items-center justify-center rounded-full bg-[#E50914] font-mono text-xs font-bold text-white shrink-0">
                    2
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-white">
                      Hoặc mở Menu trình duyệt (⋮) → Lưu và chia sẻ → Cài đặt trang dưới dạng ứng dụng
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                      Sau khi cài, KKPhim TV sẽ chạy trong cửa sổ riêng độc lập, có biểu tượng trên thanh Taskbar / Desktop.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between border-t border-[#232735] bg-[#0F1118] px-6 py-3.5">
          <button
            type="button"
            data-tv-focus="true"
            onClick={handleCopyUrl}
            className="mr-3 mb-1 flex h-9 items-center rounded-lg border border-[#2A2F3E] bg-[#171A23] px-3.5 text-xs font-medium text-zinc-200 hover:bg-[#232735] whitespace-nowrap"
          >
            <Copy className="mr-1.5 h-3.5 w-3.5 text-[#FACC15]" />
            <span>{copied ? 'Đã sao chép link!' : 'Sao chép link trang'}</span>
          </button>

          <button
            type="button"
            data-tv-focus="true"
            onClick={onClose}
            className="mb-1 flex h-9 items-center rounded-lg bg-[#232735] px-5 text-xs font-semibold text-white hover:bg-[#2F3547] whitespace-nowrap"
          >
            Đã hiểu
          </button>
        </div>
      </div>
    </div>
  );
}
