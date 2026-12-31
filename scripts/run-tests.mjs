import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import esbuild from "esbuild";

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "portfolio-tests-"));
const outfile = path.join(tmpDir, "bundle.cjs");

try {
  await esbuild.build({
    entryPoints: [path.resolve("tests/security-and-resilience.test.ts")],
    bundle: true,
    platform: "node",
    format: "cjs",
    outfile,
    tsconfig: path.resolve("tsconfig.json"),
    external: ["next/*"],
  });

  const result = spawnSync(process.execPath, ["--test", outfile], {
    stdio: "inherit",
    env: { ...process.env, NODE_ENV: "test" },
  });

  process.exitCode = result.status ?? 1;
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
