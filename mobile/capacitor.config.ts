import { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.genesis.may",
  appName: "MayGPT",
  webDir: "dist",
  // Ensure the web assets are bundled before syncing
  bundledWebRuntime: false,
  plugins: {
    SplashScreen: {
      // Logic: Keep it visible until the app signals it's ready (manual hide)
      launchAutoHide: false,

      // Fallback: If App.tsx fails to call hide(), hide after 3 seconds
      launchShowDuration: 3000,

      // Aesthetics
      launchFadeOutDuration: 500, // Smoother transition than 3000ms
      backgroundColor: "#422ad5",

      // Android Specifics
      androidScaleType: "CENTER_CROP",
      splashFullScreen: false, // Changed to false for better status bar compatibility
      splashImmersive: false,

      // Loading Indicators (optional, usually better to use a React-based loader)
      showSpinner: false,
      spinnerColor: "#FFFFFF",
    },
    SystemBars: {
      // Essential for modern "edge-to-edge" Android 15+ looks
      enabled: true,
      insetsHandling: "css",
    },
  },
  android: {
    // Allows the app content to flow behind the system navigation/status bars
    adjustMarginsForEdgeToEdge: "auto",
    // Use the modern splash screen API
    useLegacySplashScreen: false,
  },
};

export default config;
