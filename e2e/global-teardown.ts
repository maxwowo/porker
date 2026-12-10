import { execSync } from "node:child_process";

// Playwright kills the webServer process, which leaves Wrangler/Vite
// grandchildren orphaned (and their registry entries stale, breaking the
// next run's service-binding discovery). Free the ports directly so every
// run starts from a clean slate. Best-effort: on machines without
// fuser/pkill this is a no-op and the next run's stack script clears the
// registry itself.
export default function globalTeardown(): void {
  try {
    execSync(
      "fuser -k 5173/tcp 8787/tcp 8788/tcp 2>/dev/null; pkill -f 'wrangler-dist/cli.js' 2>/dev/null; true",
      { stdio: "ignore" },
    );
  } catch {
    // Teardown must never fail the run.
  }
}
