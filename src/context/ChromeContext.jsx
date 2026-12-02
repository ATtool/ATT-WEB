import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

const ChromeContext = createContext(null);

const INSTALLED_STORAGE_KEY = '@att_pwa_installed';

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

export function ChromeProvider({ children }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [standalone, setStandalone] = useState(false);
  const [mobileOrTablet, setMobileOrTablet] = useState(false);
  const [installGuideOpen, setInstallGuideOpen] = useState(false);
  const [online, setOnline] = useState(true);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  const showToast = useCallback((message, duration = 3200) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), duration);
  }, []);

  useEffect(() => {
    const syncDevice = () => setMobileOrTablet(isMobileOrTabletDevice());
    const syncStandalone = () => setStandalone(isStandaloneMode() || hasPersistedInstall());

    syncDevice();
    syncStandalone();
    setOnline(navigator.onLine);

    const onInstalled = () => {
      persistInstallState(true);
      setStandalone(true);
      showToast('App installed. You can now use it offline.');
    };
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);

    const touchQuery = window.matchMedia?.('(hover: none) and (pointer: coarse)');
    const standaloneQuery = window.matchMedia?.('(display-mode: standalone)');
    const onStandaloneChange = () => syncStandalone();

    window.addEventListener('appinstalled', onInstalled);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    touchQuery?.addEventListener?.('change', syncDevice);
    standaloneQuery?.addEventListener?.('change', onStandaloneChange);

    return () => {
      window.removeEventListener('appinstalled', onInstalled);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      touchQuery?.removeEventListener?.('change', syncDevice);
      standaloneQuery?.removeEventListener?.('change', onStandaloneChange);
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, [showToast]);

  const install = useCallback(() => {
    if (standalone) {
      showToast('Already installed on this device.');
      return;
    }
    setInstallGuideOpen(true);
  }, [standalone, showToast]);

  const canOfferInstall = mobileOrTablet && !standalone;

  const value = useMemo(
    () => ({
      drawerOpen,
      openDrawer: () => setDrawerOpen(true),
      closeDrawer: () => setDrawerOpen(false),
      install,
      canOfferInstall,
      standalone,
      installGuideOpen,
      setInstallGuideOpen,
      online,
      toast,
      showToast,
    }),
    [drawerOpen, install, canOfferInstall, standalone, installGuideOpen, online, toast, showToast]
  );

  return <ChromeContext.Provider value={value}>{children}</ChromeContext.Provider>;
}

export function useChrome() {
  const value = useContext(ChromeContext);
  if (!value) throw new Error('useChrome must be used inside ChromeProvider');
  return value;
}
