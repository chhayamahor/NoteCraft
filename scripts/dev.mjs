import { spawn } from "node:child_process";
import path from "node:path";

const npmCmd = process.platform === "win32" ? "npm.cmd" : "npm";
const rootDir = process.cwd();

function startApp(name, folder, script) {
  const cwd = path.join(rootDir, folder);
  const child = spawn(npmCmd, ["run", script], {
    cwd,
    stdio: "inherit",
    shell: process.platform === "win32",
  });

  child.on("exit", (code) => {
    if (code && code !== 0) {
      console.error(`[${name}] exited with code ${code}`);
    }
  });

  return child;
}

const backend = startApp("backend", "backend", "start:dev");
const frontend = startApp("frontend", "frontend", "dev");

function shutdown() {
  backend.kill("SIGINT");
  frontend.kill("SIGINT");
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
