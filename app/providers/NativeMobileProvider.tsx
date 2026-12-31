'use client';

import React, { useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useColorMode, useToast } from '@chakra-ui/react';
import { Capacitor } from '@capacitor/core';
import { overlayManager } from '../services/overlayManager';
import { navigationHistory } from './RouteTracker';
import stores from '../store/stores';
import { usePushNotifications } from '../hooks/usePushNotifications';
import { LAST_ROLE_KEY, ROLE_HOME } from '../component/mobile/RoleSwitch';
import { AUTH_TOKEN } from '../config/utils/variables';

export const NativeMobileProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  usePushNotifications();
  const router = useRouter();
  const pathname = usePathname();
  const { colorMode } = useColorMode();
  const toast = useToast();

  const lastBackPressRef = useRef<number>(0);

  // Opening the app from its icon goes back to the last used role (shop, jobs or admin)
  useEffect(() => {
    if (!Capacitor.isNativePlatform() || sessionStorage.getItem('app_started')) return;
    sessionStorage.setItem('app_started', '1');
    const lastRole = ROLE_HOME[localStorage.getItem(LAST_ROLE_KEY) || ''];
    if (lastRole && localStorage.getItem(AUTH_TOKEN) && window.location.pathname === '/') router.replace(lastRole);
  }, [router]);

  // Synchronize Status Bar & Window background styling with current theme
  useEffect(() => {
    const isDark = colorMode === 'dark';
    const themeBg = isDark ? '#070B14' : '#FFFFFF';

    if (typeof document !== 'undefined') {
      document.documentElement.style.backgroundColor = themeBg;
      document.body.style.backgroundColor = themeBg;
    }

    if (!Capacitor.isNativePlatform()) return;

    const syncStatusBar = async () => {
      try {
        const { StatusBar, Style } = await import('@capacitor/status-bar');

        // Overlay webview so header backgrounds flow into status bar
        await StatusBar.setOverlaysWebView({ overlay: false });

        // Style.Dark: light text/icons for dark background
        // Style.Light: dark text/icons for light background
        await StatusBar.setStyle({
          style: isDark ? Style.Dark : Style.Light,
        });

        if (Capacitor.getPlatform() === 'android') {
          try {
            await StatusBar.setBackgroundColor({
              color: isDark ? '#070B14' : '#FFFFFF',
            });
          } catch {
            // Android 15+ edge-to-edge ignores setBackgroundColor
          }
          try {
            (window as any).AndroidSystemBars?.setSystemBars?.(isDark);
          } catch {
            // fallback to Capacitor StatusBar
          }
        }

        // Measure native status bar height and update CSS custom property
        const info = await StatusBar.getInfo();
        if (info && typeof info.height === 'number' && info.height > 0) {
          document.documentElement.style.setProperty(
            '--capacitor-safe-area-top',
            `${info.height}px`
          );
        }
      } catch (err) {
        console.warn('[NativeMobileProvider] StatusBar sync warning:', err);
      }
    };

    syncStatusBar();
  }, [colorMode]);

  // Centralized Hardware / Gesture Back Button Handler
  useEffect(() => {
    const isNative = Capacitor.isNativePlatform();

    const handleBackButton = async () => {
      // 1. Priority 1: Check and close any open overlay (modal, drawer, sheet, dialog)
      if (overlayManager.hasOpenOverlays()) {
        const closed = overlayManager.closeTopOverlay();
        if (closed) return;
      }

      // 1b. Fallback store check (cart drawer or side drawer)
      if (stores.cartStore?.isCartOpen) {
        stores.cartStore.closeCart();
        return;
      }
      if (stores.layout?.openMobileSideDrawer) {
        stores.layout.setOpenMobileSideDrawer(false);
        return;
      }

      // 2. Priority 2: Nested page navigation
      const currentPath =
        (typeof window !== 'undefined' ? window.location.pathname : '') ||
        pathname ||
        '/';
      const currentSearch =
        typeof window !== 'undefined' ? window.location.search : '';

      const isRoot = (currentPath === '/' || currentPath === '/home') && !currentSearch;

      if (!isRoot) {
        if (navigationHistory.length > 1) {
          const prevUrl = navigationHistory.popToPrevious();
          if (prevUrl) {
            router.push(prevUrl);
            return;
          }
        }

        if (typeof window !== 'undefined' && window.history.length > 1) {
          window.history.back();
          return;
        }

        router.push('/');
        return;
      }

      // 3. Priority 3: On Root / Home screen -> Exit native App with double-press protection
      if (!isNative) return;

      const now = Date.now();
      if (now - lastBackPressRef.current < 2000) {
        try {
          const { App } = await import('@capacitor/app');
          await App.exitApp();
        } catch {
          // ignore
        }
      } else {
        lastBackPressRef.current = now;
        toast({
          title: 'Press back again to exit',
          status: 'info',
          duration: 2000,
          isClosable: false,
          position: 'bottom',
          variant: 'solid',
        });
      }
    };

    let backButtonHandle: any = null;
    let isDisposed = false;

    // Only register native Capacitor back listener on actual native devices
    if (isNative) {
      import('@capacitor/app')
        .then(({ App }) => App.addListener('backButton', () => handleBackButton()))
        .then((handle) => {
          if (isDisposed) {
            handle?.remove?.();
          } else {
            backButtonHandle = handle;
          }
        })
        .catch(() => {});
    }

    const onDocumentBackButton = (e: any) => {
      e?.preventDefault?.();
      handleBackButton();
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('backbutton', onDocumentBackButton);
    }

    return () => {
      isDisposed = true;
      if (backButtonHandle && typeof backButtonHandle.remove === 'function') {
        backButtonHandle.remove();
      }
      if (typeof document !== 'undefined') {
        document.removeEventListener('backbutton', onDocumentBackButton);
      }
    };
  }, [pathname, router, toast]);

  // Keyboard Escape key support for Web/Desktop overlay dismissal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && overlayManager.hasOpenOverlays()) {
        overlayManager.closeTopOverlay();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return <>{children}</>;
};

export default NativeMobileProvider;
