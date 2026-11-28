/** Runs once when a Next.js server starts: validate the environment so a bad config fails at boot, not mid-request. */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") await import("./lib/env");
}
