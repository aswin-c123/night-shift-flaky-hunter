import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
if (args.length < 3 || !args[0] || !args[1] || !args[2]) {
  console.log("Usage: node src/scout.mjs <testFile> <runs> <outFile>");
  process.exit(2);
}

const [testFile, runsArg, outFile] = args;
const targetRuns = Number.parseInt(runsArg, 10);

fs.mkdirSync(path.dirname(outFile), { recursive: true });

let doneRuns = 0;
if (fs.existsSync(outFile)) {
  const content = fs.readFileSync(outFile, "utf8");
  const lines = content.split("\n").filter(line => line.trim().length > 0);
  doneRuns = lines.length;
}

for (let run = doneRuns + 1; run <= targetRuns; run++) {
  const start = Date.now();
  const result = spawnSync(process.execPath, ["--test", testFile], {
    encoding: "utf8",
    timeout: 60000,
  });
  const ms = Date.now() - start;
  const passed = result.status === 0;
  const error = passed
    ? ""
    : ((result.stdout || "") + (result.stderr || "")).slice(-500);
  fs.appendFileSync(
    outFile,
    JSON.stringify({ run, passed, ms, error }) + "\n"
  );
}

let totalRuns = 0;
let failedRuns = 0;
if (fs.existsSync(outFile)) {
  const finalContent = fs.readFileSync(outFile, "utf8");
  const finalLines = finalContent.split("\n").filter(line => line.trim().length > 0);
  totalRuns = finalLines.length;
  for (const line of finalLines) {
    try {
      const data = JSON.parse(line);
      if (!data.passed) {
        failedRuns++;
      }
    } catch {
      // ignore
    }
  }
}

console.log(`runs=${totalRuns} failed=${failedRuns}`);
