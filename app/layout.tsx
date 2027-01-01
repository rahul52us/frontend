'use client';

import { ChakraProvider, ColorModeScript } from "@chakra-ui/react";
import dynamic from "next/dynamic";
import MainLayout from "./layouts/mainLayout/MainLayout";
import { usePathname } from "next/navigation";
import { Suspense, useEffect } from "react";
import stores from "./store/stores";
import Notification, { renderAppToast } from "./component/common/Notification/Notification";
import LoadErrorBanner from "./component/common/LoadError/LoadErrorBanner";
import Image from "next/image";
import { headingFont, bodyFont } from "../lib/fonts";
import { theme } from "./theme/theme";
import { ThemeProvider } from "./theme/ThemeContext";
import NativeMobileProvider from "./providers/NativeMobileProvider";
import RouteTracker from "./providers/RouteTracker";
import "./globals.css";

// Split non-storefront layouts & floating support widgets out of the consumer home bundle
const AuthenticationLayout = dynamic(
  () => import("./layouts/authenticationLayout/AuthenticationLayout")
);
const DashboardLayout = dynamic(
  () => import("./layouts/dashboardLayout/DashboardLayout")
);
const WhatsAppButton = dynamic(
  () => import("./component/common/whatsApp/whatsAppButton"),
  { ssr: false }
);

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { companyStore: { getCompanyDetails } } = stores;
  const pathname = usePathname();

  useEffect(() => {
    getCompanyDetails();
  }, [getCompanyDetails]);

  // Prevent multi-touch pinch-to-zoom on mobile browsers that ignore user-scalable=no
  useEffect(() => {
    const preventPinch = (e: TouchEvent) => {
      if (e.touches.length > 1) {
        e.preventDefault();
      }
    };
    const preventGesture = (e: Event) => {
      e.preventDefault();
    };
    document.addEventListener("touchmove", preventPinch, { passive: false });
    document.addEventListener("gesturestart", preventGesture, { passive: false });
    return () => {
      document.removeEventListener("touchmove", preventPinch);
      document.removeEventListener("gesturestart", preventGesture);
    };
  }, []);

  const getLayout = () => {
    if (pathname === '/login' || pathname === '/register' || pathname === "/forgot-password" || pathname === '/signUp') {
      return AuthenticationLayout;
    } else if (pathname.startsWith('/dashboard')) {
      return DashboardLayout;
    }
    return MainLayout;
  };

  const LayoutComponent = getLayout();

  return (
    <html lang="en" className={`${headingFont.variable} ${bodyFont.variable}`} suppressHydrationWarning>
      <head>
        <title>Business Sahayata — Local Marketplace</title>
        <link rel="icon" type="image/svg+xml" href="/images/business-sahayata-logo.svg" />
        <link rel="dns-prefetch" href="https://images.unsplash.com" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1.0, viewport-fit=cover"
        />
        {/* Anti-flash inline script */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var mode = localStorage.getItem('app_theme_mode') || 'light';
                  var resolved = mode;
                  if (mode === 'system') {
                    resolved = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
                  }
                  // Keep chakra-ui-color-mode aligned immediately before hydration
                  localStorage.setItem('chakra-ui-color-mode', resolved);
                  document.documentElement.setAttribute('data-theme', resolved);
                  if (resolved === 'dark') {
                    document.documentElement.classList.add('chakra-ui-dark');
                    document.documentElement.classList.remove('chakra-ui-light');
                    document.documentElement.style.colorScheme = 'dark';
                    document.documentElement.style.backgroundColor = '#070B14';
                  } else {
                    document.documentElement.classList.add('chakra-ui-light');
                    document.documentElement.classList.remove('chakra-ui-dark');
                    document.documentElement.style.colorScheme = 'light';
                    document.documentElement.style.backgroundColor = '#F8FAFC';
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
        <ColorModeScript type="localStorage" initialColorMode={theme.config.initialColorMode} />
      </head>

      <body
        className={`${headingFont.variable} ${bodyFont.variable} font-body`}
        style={{
          margin: 0,
          padding: 0,
        }}
      >
        <noscript>
          <Image
            alt=""
            height={1}
            width={1}
            style={{ display: "none" }}
            src="https://www.facebook.com/tr?id=615471921116956&ev=PageView&noscript=1"
          />
        </noscript>

        <ChakraProvider
          theme={theme}
          toastOptions={{
            defaultOptions: {
              position: "top",
              duration: 3500,
              isClosable: true,
              render: renderAppToast,
            },
          }}
        >
          <ThemeProvider>
            <NativeMobileProvider>
              <Suspense fallback={null}>
                <RouteTracker />
              </Suspense>
              <Notification />
              <LoadErrorBanner />
              <LayoutComponent>{children}</LayoutComponent>
              <WhatsAppButton />
            </NativeMobileProvider>
          </ThemeProvider>
        </ChakraProvider>
      </body>
    </html>
  );
}
