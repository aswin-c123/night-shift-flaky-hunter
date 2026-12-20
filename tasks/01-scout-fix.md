Fix src/scout.mjs. Read it, then write the whole corrected file. Keep the behaviour in tasks/01-scout.md.

Running it gives this error:
ReferenceError: require is not defined in ES module scope, you can use import instead

Fix all four problems:
1. Use ES module imports only: import { spawnSync } from "node:child_process"; import fs from "node:fs"; import path from "node:path";
2. Build each JSON line with JSON.stringify({ run, passed, ms, error }). Do not build JSON by joining strings.
3. "ms" is the run time in milliseconds: take Date.now() before and after spawnSync.
4. Create the output folder with fs.mkdirSync(path.dirname(outFile), { recursive: true }).

Also: "error" is (stdout + stderr).slice(-500) when the run failed, and stdout or stderr may be null.
The final "runs=" number is the number of non-empty lines in outFile.
