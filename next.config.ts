import { execFileSync } from "node:child_process";
import { join } from "node:path";
import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD } from "next/constants";

import { indexNowHeaders } from "./scripts/indexnow-config.mjs";

const nextConfig: NextConfig = {
  experimental: {
    useTypeScriptCli: false,
  },
  headers: indexNowHeaders,
  images: {
    formats: ["image/avif", "image/webp"],
  },
};

export default function config(phase: string): NextConfig {
  if (phase === PHASE_PRODUCTION_BUILD || phase === PHASE_DEVELOPMENT_SERVER) {
    execFileSync(process.execPath, [join(process.cwd(), "scripts", "generate-llms.mjs")], {
      stdio: "inherit",
    });
  }

  return nextConfig;
}
