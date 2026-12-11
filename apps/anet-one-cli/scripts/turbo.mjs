#!/usr/bin/env node
// Turborepo reports anonymous usage data to its vendor unless told otherwise; every invocation
// from this workspace goes through this launcher, which turns the reporting off.
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const turbo = require.resolve("turbo/bin/turbo");
const result = spawnSync(process.execPath, [turbo, ...process.argv.slice(2)], {
  stdio: "inherit",
  env: { ...process.env, TURBO_TELEMETRY_DISABLED: "1", DO_NOT_TRACK: "1" },
});
if (result.error) throw result.error;
process.exit(result.status ?? 1);
