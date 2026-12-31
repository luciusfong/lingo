import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { fontLicences, fontsUsedByBuild } from "./build-fonts";

// Relative base so the build works on GitHub Pages under /lingo/ and anywhere else.
export default defineConfig({
  base: "./",
  build: {
    // Keep small font slices as files instead of inlining them into the stylesheet.
    assetsInlineLimit: (file) => (file.endsWith(".woff2") ? false : undefined),
  },
  plugins: [
    react(),
    fontLicences(["golos-text", "noto-naskh-arabic", "noto-sans", "noto-sans-bengali", "noto-sans-kr", "noto-sans-thai-looped", "noto-serif-kr", "noto-serif-tibetan", "pt-serif"]),
    // Builds sw.js, which saves the website for offline use. src/lib/offline.ts registers it.
    VitePWA({
      manifest: false,
      injectRegister: false,
      workbox: {
        // Without these, a new version would wait until every open Lingo tab is closed.
        skipWaiting: true,
        clientsClaim: true,
        globPatterns: ["index.html", "assets/*.{js,css,woff2}"],
        // Saves only the font slices the app's own text needs (all of them are several MB).
        manifestTransforms: [
          (entries) => {
            const used = fontsUsedByBuild("dist/assets");
            const manifest = entries.filter(
              ({ url }) => !url.endsWith(".woff2") || used.has(url.split("/").pop()!),
            );
            return { manifest, warnings: [] };
          },
        ],
        // Other slices, such as for an unusual word the microphone heard, are saved once used.
        runtimeCaching: [
          {
            urlPattern: ({ request }) => request.destination === "font",
            handler: "CacheFirst",
            options: { cacheName: "lingo-fonts", expiration: { maxEntries: 200 } },
          },
        ],
      },
    }),
  ],
});
