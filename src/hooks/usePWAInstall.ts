import { useCallback, useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

declare global {
  interface Window {
    __KK_DEFERRED_PROMPT__?: BeforeInstallPromptEvent | null;
    __KK_PWA_INSTALLED__?: boolean;
  }
}

export type InstallOutcome = 'accepted' | 'dismissed' | 'unavailable';

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.__KK_PWA_INSTALLED__) return true;
  try {
    if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) {
      return true;
    }
  } catch {
    // Ignore older browsers without matchMedia support
  }
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return nav.standalone === true;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(() => {
    if (typeof window !== 'undefined' && window.__KK_DEFERRED_PROMPT__) {
      return window.__KK_DEFERRED_PROMPT__;
    }
    return null;
  });
  const [isInstalled, setIsInstalled] = useState<boolean>(() => detectStandalone());
  const [isInstalling, setIsInstalling] = useState(false);
  const [swReady, setSwReady] = useState(false);

  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  const isIOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (typeof navigator !== 'undefined' &&
      navigator.platform === 'MacIntel' &&
      navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const isTVOrProjector = /TV|SmartTV|AFT|BRAVIA|Tizen|Web0S|Projector|MIBOX|SHIELD/i.test(ua);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const syncDeferred = () => {
      if (window.__KK_DEFERRED_PROMPT__) {
        setDeferredPrompt(window.__KK_DEFERRED_PROMPT__);
      }
    };

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      const promptEvent = e as BeforeInstallPromptEvent;
      window.__KK_DEFERRED_PROMPT__ = promptEvent;
      setDeferredPrompt(promptEvent);
    };

    const handleInstalled = () => {
      window.__KK_DEFERRED_PROMPT__ = null;
      window.__KK_PWA_INSTALLED__ = true;
      setDeferredPrompt(null);
      setIsInstalled(true);
      setIsInstalling(false);
    };

    syncDeferred();

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('kk-pwa-installable', syncDeferred);
    window.addEventListener('appinstalled', handleInstalled);
    window.addEventListener('kk-pwa-installed', handleInstalled);

    let mediaQuery: MediaQueryList | null = null;
    const handleDisplayChange = () => {
      if (detectStandalone()) {
        setIsInstalled(true);
      }
    };
    try {
      if (window.matchMedia) {
        mediaQuery = window.matchMedia('(display-mode: standalone)');
        if (mediaQuery.addEventListener) {
          mediaQuery.addEventListener('change', handleDisplayChange);
        }
      }
    } catch {
      // Ignore matchMedia listener errors on legacy Chromium
    }

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready
        .then(() => setSwReady(true))
        .catch(() => setSwReady(false));
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('kk-pwa-installable', syncDeferred);
      window.removeEventListener('appinstalled', handleInstalled);
      window.removeEventListener('kk-pwa-installed', handleInstalled);
      if (mediaQuery && mediaQuery.removeEventListener) {
        mediaQuery.removeEventListener('change', handleDisplayChange);
      }
    };
  }, []);

  const install = useCallback(async (): Promise<InstallOutcome> => {
    const promptEvent = deferredPrompt || window.__KK_DEFERRED_PROMPT__;
    if (!promptEvent) return 'unavailable';

    setIsInstalling(true);
    try {
      await promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      if (outcome === 'accepted') {
        window.__KK_DEFERRED_PROMPT__ = null;
        setDeferredPrompt(null);
        setIsInstalled(true);
      }
      return outcome;
    } catch {
      return 'unavailable';
    } finally {
      setIsInstalling(false);
    }
  }, [deferredPrompt]);

  return {
    isInstallable: Boolean(deferredPrompt) && !isInstalled,
    isInstalled,
    isInstalling,
    isIOS,
    isAndroid,
    isTVOrProjector,
    swReady,
    install,
  };
}
