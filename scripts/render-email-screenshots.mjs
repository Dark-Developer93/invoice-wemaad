/**
 * Render every transactional email (EN + AR) to PNG.
 * Usage: node scripts/render-email-screenshots.mjs
 */
import { spawnSync } from "child_process";
import path from "path";
import { fileURLToPath } from "url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = process.env.OUT_DIR || "/opt/cursor/artifacts/emails";

const result = spawnSync(
  "pnpm",
  ["exec", "vitest", "run", "lib/email/__tests__/renderEmailScreenshots.test.ts"],
  {
    cwd: root,
    stdio: "inherit",
    env: {
      ...process.env,
      EMAIL_SCREENSHOTS: "1",
      OUT_DIR: out,
    },
  },
);

process.exit(result.status ?? 1);
