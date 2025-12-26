import { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.genesis.may",
  appName: "MayGPT",
  webDir: "dist",
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      backgroundColor: "hsla(276, 100%, 50%, 1)",
      showSpinner: false,
    },
    SystemBars: {
      // Enables the modern edge-to-edge behavior
      enabled: true,
      // Automatically injects --safe-area-inset-* variables into your CSS
      insetsHandling: "css",
    },
  },
  android: {
    // "auto" is recommended for v8 to handle Android 15+ modern enforcement
    adjustMarginsForEdgeToEdge: "auto",
  },
};

export default config;
