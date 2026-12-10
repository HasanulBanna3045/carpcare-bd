import fs from "node:fs";
import path from "node:path";

/**
 * Resolves the vision API key for the fish scanner.
 *
 * Preference order:
 *   1. GEMINI_API_KEY / VISION_API_KEY environment variable (production).
 *   2. `vision-key.json` at the project root.
 *
 * The file fallback exists because this preview platform regenerates `.env`
 * on every build, which silently wiped the key and made the scanner fall back
 * to generic offline advice. Operators should still prefer the env var; the
 * file is a convenience so the feature keeps working here.
 */

let cached: string | null | undefined;

function readKeyFile(): string | null {
  try {
    const file = path.join(process.cwd(), "vision-key.json");
    if (!fs.existsSync(file)) return null;
    const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
    const key = typeof parsed?.apiKey === "string" ? parsed.apiKey.trim() : "";
    return key || null;
  } catch {
    return null;
  }
}

export function getVisionKey(): string | null {
  if (cached !== undefined) return cached;
  const fromEnv =
    process.env.GEMINI_API_KEY?.trim() || process.env.VISION_API_KEY?.trim() || "";
  cached = fromEnv || readKeyFile();
  return cached;
}

/** Let tests or a key rotation clear the memoised value. */
export function resetVisionKeyCache() {
  cached = undefined;
}
