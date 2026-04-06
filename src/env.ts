// env.ts
declare const process: any;

/**
 * Safely pick the first defined environment variable among the given keys.
 * Works with both Node's process.env and Vite's import.meta.env.
 */
function pickEnv(...keys: string[]): string | undefined {
  const viteEnv =
    typeof import.meta !== "undefined" &&
    typeof (import.meta as any).env !== "undefined"
      ? (import.meta as any).env
      : undefined;

  for (const key of keys) {
    if (viteEnv && viteEnv[key] != null) {
      return String(viteEnv[key]);
    }
    if (typeof process !== "undefined" && process.env && process.env[key] != null) {
      return String(process.env[key]);
    }
  }
  return undefined;
}

/**
 * Unified environment constants — automatically reflect .env changes.
 */
export const ENV = {
  /** Base API URL (e.g. VITE_API_BASE, REACT_APP_API_BASE, or fallback) */
  API_BASE:
    pickEnv("VITE_API_BASE", "REACT_APP_API_BASE", "API_BASE") ??
    "http://localhost:3000",

  /** Node or Vite environment name (e.g. development / production) */
  NODE_ENV:
    pickEnv("VITE_NODE_ENV", "NODE_ENV") ??
    (typeof process !== "undefined" ? process.env?.NODE_ENV : "development") ??
    "development",
};

// Optional: log current ENV for verification (remove in production)
if (ENV.NODE_ENV !== "production") {
  console.log("[ENV Loaded]", ENV);
}
