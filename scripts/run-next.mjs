
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
const args = process.argv.slice(2);
const command = args[0] ?? "dev";

function canLoadNativeSwc() {
  if (process.platform !== "win32") return true;

  try {
    require("@next/swc-win32-x64-msvc");
    return true;
  } catch {
    return false;
  }
}

const env = { ...process.env };
const nextArgs = [...args];

if (!canLoadNativeSwc()) {
  const wasmDir = path.resolve(
    process.cwd(),
    "node_modules/@next/swc-wasm-nodejs"
  );

  if (existsSync(path.join(wasmDir, "wasm.js"))) {
    env.NEXT_TEST_WASM_DIR = wasmDir;
    env.NEXT_TEST_WASM = "1";

    if (
      (command === "dev" || command === "build") &&
      !nextArgs.includes("--webpack")
    ) {
      nextArgs.splice(1, 0, "--webpack");
    }

    console.log(
      "[notecraft] Native SWC binary is blocked by Windows Application Control; using WASM SWC + webpack mode."
    );
  }
}

const nextBin = require.resolve("next/dist/bin/next");

const child = spawn(process.execPath, [nextBin, ...nextArgs], {
  stdio: "inherit",
  env,
});

child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  process.exit(code ?? 0);
});
