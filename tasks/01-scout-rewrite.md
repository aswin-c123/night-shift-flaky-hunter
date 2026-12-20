Do not read or search any file. Make exactly one write_file call that overwrites src/scout.mjs, then stop.

src/scout.mjs is an ES module. It must never use require(). Its first lines are:
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

Usage: node src/scout.mjs <testFile> <runs> <outFile>
1. If an argument is missing, print the usage line and exit with code 2.
2. Create the folder: fs.mkdirSync(path.dirname(outFile), { recursive: true })
3. Runs already done = number of non-empty lines in outFile (0 if it does not exist).
4. For each run number after that, up to <runs>:
   - take Date.now(), then spawnSync(process.execPath, ["--test", testFile], { encoding: "utf8", timeout: 60000 }), then take Date.now() again for ms
   - passed is true only if result.status === 0
   - error is "" if passed, else ((result.stdout || "") + (result.stderr || "")).slice(-500)
   - append JSON.stringify({ run, passed, ms, error }) + "\n" with fs.appendFileSync, immediately
5. At the end print: runs=<number of non-empty lines> failed=<number with passed false>
