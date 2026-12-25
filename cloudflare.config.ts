import { bindings, defineConfig } from "cf/config";

// Pages and images in public/ are static assets. The Worker in src/worker.js runs for /api/* and for the
// videos, which it reads from the assets (env.ASSETS) so it can answer Range requests: Safari needs those to play.
export default defineConfig({
  accountId: "e08cf34791c345d67965ebb715a9b078",
  worker: {
    name: "sevenstarsmovers",
    compatibilityDate: "2026-12-19",
    entrypoint: "./src/worker.js",
    assets: {
      htmlHandling: "auto-trailing-slash",
      notFoundHandling: "404-page",
      runWorkerFirst: ["/api/*", "/assets/video/*"],
    },
    env: { ASSETS: bindings.assets() },
    workersDev: true,
    // Preview branches get their own workers.dev URL (public, but marked noindex).
    previewUrls: true,
  },
});
