import { Capacitor } from "@capacitor/core";

/**
 * Saves the website for offline use after the first visit. A new version is downloaded in the
 * background and shows on the next load, so a page in use is never reloaded.
 * The Android app already has every file inside it, so it needs none of this.
 */
export function enableOffline() {
  if (!import.meta.env.PROD || Capacitor.isNativePlatform() || !("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((e) => console.warn("Offline use is unavailable", e));
  });
}
