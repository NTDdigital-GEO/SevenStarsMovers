import { defineConfig } from "cf/config";

// Static site with no Worker script: `npm run deploy` uploads ./public as the
// assets of the `sevenstarsmovers` Worker in the NTD Digital GEO account.
export default defineConfig({
  accountId: "e08cf34791c345d67965ebb715a9b078",
  worker: {
    name: "sevenstarsmovers",
    compatibilityDate: "2026-12-19",
    assets: {
      htmlHandling: "auto-trailing-slash",
      notFoundHandling: "none",
    },
    workersDev: true,
    previewUrls: false,
  },
});
