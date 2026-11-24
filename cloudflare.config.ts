import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "mealevaluation-v2",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-11-02",
    domains: ["meals-cf.giambattista.io", "meals-v2-cf.giambattista.io"],
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
    },
  }),
});
