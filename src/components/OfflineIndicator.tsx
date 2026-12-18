import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface OfflineIndicatorProps {
  raised?: boolean;
}

export function OfflineIndicator({ raised = false }: OfflineIndicatorProps) {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed left-5 z-50 flex items-center rounded-xl border border-amber-600/70 bg-[#241B0E] px-4 py-2.5 text-xs font-medium text-amber-100 shadow-2xl ${
        raised ? 'bottom-14' : 'bottom-5'
      }`}
    >
      <WifiOff className="mr-2 h-4 w-4 text-[#FACC15] shrink-0" />
      <span>Mất kết nối mạng — Đang hiển thị dữ liệu đã lưu đệm</span>
    </div>
  );
}
