import { SplashScreen } from "@capacitor/splash-screen";
import { useEffect } from "react";
import ChatWindow from "./ChatWindow";

export default function App() {
  useEffect(() => {
    // Hide the splash screen manually once the component mounts
    const hideSplash = async () => {
      await SplashScreen.hide();
    };

    hideSplash();
  }, []);

  return (
    <div>
      <ChatWindow />
    </div>
  );
}
