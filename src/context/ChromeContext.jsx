import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

const ChromeContext = createContext(null);

const INSTALLED_STORAGE_KEY = '@att_pwa_installed';
const DISMISSED_SESSION_KEY = '@att_install_popup_dismissed';

const isStandaloneMode = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.navigator.standalone === true);

const hasPersistedInstall = () => {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(INSTALLED_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
};

const persistInstallState = (installed) => {
  try {
    if (typeof localStorage === 'undefined') return;
    if (installed) localStorage.setItem(INSTALLED_STORAGE_KEY, '1');
    else localStorage.removeItem(INSTALLED_STORAGE_KEY);
  } catch {
    /* ignored */
  }
};

const isPopupDismissed = () => {
  try {
    return typeof sessionStorage !== 'undefined' && sessionStorage.getItem(DISMISSED_SESSION_KEY) === '1';
  } catch {
    return false;
  }
};

const isMobileOrTabletDevice = () => {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isMobileOrTabletUa =
    /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini|tablet|playbook|silk|mobile/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ||
    navigator.userAgentData?.mobile === true;
  const isTouchPrimary =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(hover: none) and (pointer: coarse)').matches;
  return isMobileOrTabletUa || isTouchPrimary;
};

const isIosDevice = () =>
  typeof navigator !== 'undefined' &&
  (/iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) &&
  !window.MSStream;

export function ChromeProvider({ children }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [standalone, setStandalone] = useState(false);
  const [mobileOrTablet, setMobileOrTablet] = useState(false);
  const [installPopupVisible, setInstallPopupVisible] = useState(false);
  const [iosHelp, setIosHelp] = useState(false);
  const [online, setOnline] = useState(true);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  const showToast = useCallback((message, duration = 3200) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), duration);
  }, []);

  const dismissInstallPopup = useCallback(() => {
    setInstallPopupVisible(false);
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(DISMISSED_SESSION_KEY, '1');
      }
    } catch {
      /* ignored */
    }
  }, []);

  useEffect(() => {
    const syncDevice = () => setMobileOrTablet(isMobileOrTabletDevice());
    const syncStandalone = () => setStandalone(isStandaloneMode() || hasPersistedInstall());

    syncDevice();
    syncStandalone();
    setOnline(navigator.onLine);

    const onInstall = (event) => {
      event.preventDefault();
      // Browser fired beforeinstallprompt, meaning the PWA is not currently installed.
      persistInstallState(false);
      setStandalone(isStandaloneMode());
      setInstallPrompt(event);
    };
    const onInstalled = () => {
      persistInstallState(true);
      setInstallPrompt(null);
      setStandalone(true);
      setInstallPopupVisible(false);
      showToast('App installed. You can now use it offline.');
    };
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);

    const touchQuery = window.matchMedia?.('(hover: none) and (pointer: coarse)');
    const standaloneQuery = window.matchMedia?.('(display-mode: standalone)');
    const onStandaloneChange = () => syncStandalone();

    window.addEventListener('beforeinstallprompt', onInstall);
    window.addEventListener('appinstalled', onInstalled);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    touchQuery?.addEventListener?.('change', syncDevice);
    standaloneQuery?.addEventListener?.('change', onStandaloneChange);

    return () => {
      window.removeEventListener('beforeinstallprompt', onInstall);
      window.removeEventListener('appinstalled', onInstalled);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      touchQuery?.removeEventListener?.('change', syncDevice);
      standaloneQuery?.removeEventListener?.('change', onStandaloneChange);
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, [showToast]);

  useEffect(() => {
    if (!mobileOrTablet || standalone || iosHelp || isPopupDismissed()) {
      setInstallPopupVisible(false);
      return undefined;
    }
    const timer = setTimeout(() => {
      if (!isStandaloneMode() && !hasPersistedInstall() && !isPopupDismissed()) {
        setInstallPopupVisible(true);
      }
    }, 900);
    return () => clearTimeout(timer);
  }, [mobileOrTablet, standalone, iosHelp]);

  const install = useCallback(async () => {
    if (installPrompt) {
      installPrompt.prompt();
      try {
        const choice = await installPrompt.userChoice;
        if (choice?.outcome === 'accepted') {
          persistInstallState(true);
          setStandalone(true);
          setInstallPopupVisible(false);
        } else {
          dismissInstallPopup();
        }
      } catch {
        dismissInstallPopup();
      }
      setInstallPrompt(null);
      return;
    }
    if (isIosDevice()) {
      dismissInstallPopup();
      setIosHelp(true);
      return;
    }
    if (standalone) {
      setInstallPopupVisible(false);
      showToast('Already installed on this device.');
      return;
    }
    dismissInstallPopup();
    showToast('Open your browser menu and choose “Install app” or “Add to Home screen”.', 5000);
  }, [installPrompt, standalone, showToast, dismissInstallPopup]);

  const canOfferInstall = mobileOrTablet && !standalone;
  const installPopupOpen = canOfferInstall && !iosHelp && installPopupVisible;

  const value = useMemo(
    () => ({
      drawerOpen,
      openDrawer: () => setDrawerOpen(true),
      closeDrawer: () => setDrawerOpen(false),
      install,
      canInstall: !!installPrompt,
      canOfferInstall,
      installPopupOpen,
      dismissInstallPopup,
      standalone,
      iosHelp,
      setIosHelp,
      online,
      toast,
      showToast,
    }),
    [
      drawerOpen,
      install,
      installPrompt,
      canOfferInstall,
      installPopupOpen,
      dismissInstallPopup,
      standalone,
      iosHelp,
      online,
      toast,
      showToast,
    ]
  );

  return <ChromeContext.Provider value={value}>{children}</ChromeContext.Provider>;
}

export function useChrome() {
  const value = useContext(ChromeContext);
  if (!value) throw new Error('useChrome must be used inside ChromeProvider');
  return value;
}
