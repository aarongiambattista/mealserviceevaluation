# Low-Cost Deployment Guide (Cloudflare, Azure, & Docker)

## 1. Microsoft Azure (Lowest Cost: $0/month — Static Web Apps OR Container Apps)
- **Option A — Azure Static Web Apps (Free Tier: $0/month, No Container Needed)**:
  - **Yes — you can deploy directly to Azure Static Web Apps without a container!** Azure SWA natively supports **Hybrid Next.js 15** (including our `/api/analyze`, `/api/reprice`, and `/api/status` Route Handlers), keeps our `output: "standalone"` bundle well inside the 250 MB app limit, and supports up to 30 MB HTTP payloads (plenty for 10 compressed screenshots).
  - *Nuances vs. a Container*: SWA's managed serverless backend has an ephemeral disk (so our `cache.ts` automatically uses in-memory caching unless you add free `UPSTASH_REDIS_REST_URL`) and a 45-second HTTP timeout (plenty of time since AI vision calls take ~3–8s and local OCR runs in the browser). Do **not** add a `navigationFallback` block to `staticwebapp.config.json`, as Next.js handles routing natively.
- **Option B — Azure Container Apps (Consumption Plan: $0/month, Full Container Control)**:
  - Scales down to `0` replicas when idle so you pay nothing when no one is actively evaluating a meal.
  - Perpetual monthly free tier includes **180,000 vCPU-seconds**, **360,000 GiB-seconds**, and **2,000,000 requests/month** — effectively **$0.00/month** for personal and moderate public traffic.
  - Host the container image for **$0/mo** on GitHub Container Registry (`ghcr.io`) instead of Azure Container Registry (~$5/mo) to keep total Azure spend at **$0/mo**, with no SWA hybrid framework adapter constraints.

## 2. Cloudflare (Lowest Cost: $0/month)
- **Recommended Service**: **Cloudflare Workers** via OpenNext (`@opennextjs/cloudflare`)
  - **100,000 requests/day free** ($0/month on Workers Free plan, or $5/month Workers Paid), global CDN, free custom domain & SSL.
  - Note: Cloudflare Workers run on `workerd` rather than full Node 24 `node:sqlite`; our `src/lib/cache.ts` automatically degrades gracefully and pairs with **Upstash Serverless Redis Free Tier** ($0/mo) or Cloudflare KV for caching, while screenshot OCR already runs client-side in the browser via WASM (or via Gemini 2.5 Flash REST API).
- **Container Option on Cloudflare**: **Cloudflare Containers** ($5/mo Workers Paid base + pay-per-active-second compute) if deploying the unmodified `Dockerfile` directly.

## 3. Docker (Lowest Cost: $0 self-hosted or ~$4/month cloud VPS)
- A multi-stage `node:24-slim` standalone [Dockerfile](./Dockerfile) is included in the repository root (~180 MB image with native `node:sqlite` cache persistence).
- **Commands**:
  ```bash
  docker build -t meal-kit-value .
  docker run -d -p 3000:3000 -v mealkit_cache:/app/.data --env-file .env.local meal-kit-value
  ```
- **Cheapest Hosts for Docker**:
  - **Self-Hosted / Mini PC / NAS + Cloudflare Tunnel (`cloudflared`)**: **$0/month** (exposes `localhost:3000` securely on your custom HTTPS domain with zero open router ports).
  - **Oracle Cloud Always Free Tier (ARM Ampere A1 VM)**: **$0/month** (up to 4 ARM OCPUs / 24 GB RAM running Docker Engine).
  - **Hetzner Cloud (CX22 / CAX11)**: **~$4.00–$4.50/month** for a dedicated 2 vCPU / 4 GB RAM Linux VPS running Docker + Caddy.
