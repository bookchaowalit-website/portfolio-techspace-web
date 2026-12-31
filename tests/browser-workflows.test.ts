import { spawnSync } from "node:child_process";
import { expect, it } from "vitest";

// CI measures coverage by calling vitest directly, so the browser tests are started from here.
// They build the app, which fetches its fonts: without a network, run with SKIP_E2E=1 (never skipped in CI).
it.skipIf(process.env.SKIP_E2E === "1" && !process.env.CI)("the browser workflows pass", { timeout: 600_000 }, () => {
  const env = { ...process.env, NODE_ENV: "production", VITEST: "" } as NodeJS.ProcessEnv;
  const run = spawnSync(process.execPath, ["e2e/run.mjs"], { stdio: "inherit", env, timeout: 540_000 });
  expect(run.status).toBe(0);
});

// The server tests use the build that the browser tests above made.
it.skipIf(process.env.SKIP_E2E === "1" && !process.env.CI)("the built site passes the server tests", { timeout: 300_000 }, () => {
  const env = { ...process.env, NODE_ENV: "production", VITEST: "" } as NodeJS.ProcessEnv;
  const run = spawnSync(process.execPath, ["tests/server/run.mjs", "--built"], { stdio: "inherit", env, timeout: 240_000 });
  expect(run.status).toBe(0);
});
