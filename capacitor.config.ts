import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.bussinesssahayata.app',
  appName: 'bussinesssahayata',
  webDir: 'out',
  server: {
    url: 'http://192.168.0.141:3000',
    androidScheme: 'http',
    allowNavigation: ['bussinesssahayata-backend.vercel.app', '10.0.2.2', '192.168.0.141'],
    cleartext: true,
  },
  plugins: {
    StatusBar: {
      overlaysWebView: true,
      style: 'LIGHT',
      backgroundColor: '#FFFFFF',
    },
    SplashScreen: {
      launchShowDuration: 2000,
      launchAutoHide: true,
      backgroundColor: '#FFFFFF',
      showSpinner: false,
    },
    SafeArea: {
      detectViewportFitCoverChanges: true,
      initialViewportFitCover: true,
    },
  },
};

export default config;
