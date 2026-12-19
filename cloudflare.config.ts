import { defineConfig } from "cf/config";

// Pages, images and videos in public/ are static assets. The Worker in src/worker.js only runs for /api/*.
export default defineConfig({
  accountId: "e08cf34791c345d67965ebb715a9b078",
  worker: {
    name: "sevenstarsmovers",
    compatibilityDate: "2026-12-19",
    entrypoint: "./src/worker.js",
    assets: {
      htmlHandling: "auto-trailing-slash",
      notFoundHandling: "404-page",
      runWorkerFirst: ["/api/*"],
    },
    // Quote form email. Turn on once sevenstarsmovers.com is on Cloudflare and onboarded to Email Service
    // (add `bindings` to the import above):
    // env: {
    //   EMAIL: bindings.sendEmail({
    //     destinationAddress: "info@sevenstarsmovers.com",
    //     allowedSenderAddresses: ["quotes@sevenstarsmovers.com"],
    //   }),
    // },
    workersDev: true,
    // Preview branches get their own workers.dev URL (public, but marked noindex).
    previewUrls: true,
  },
});
