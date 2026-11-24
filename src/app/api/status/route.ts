import { NextResponse } from "next/server";
import { getCacheBackendName } from "@/lib/cache";
import { DEFAULT_GEMINI_API_KEY } from "@/lib/types";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({
    geminiServerConfigured: Boolean(
      process.env.GEMINI_API_KEY || DEFAULT_GEMINI_API_KEY
    ),
    openaiServerConfigured: Boolean(process.env.OPENAI_API_KEY),
    anthropicServerConfigured: Boolean(process.env.ANTHROPIC_API_KEY),
    krogerServerConfigured: Boolean(
      process.env.KROGER_CLIENT_ID && process.env.KROGER_CLIENT_SECRET
    ),
    openPricesLiveEnabled: true,
    cacheBackend: getCacheBackendName(),
    runtime: `Node.js ${process.version}`,
  });
}
