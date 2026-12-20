Create one new file: src/scout.mjs
Use plain JavaScript (ES module) and only Node built-in modules. Do not read or change other files.

Purpose: run one test file many times and record every result, to find flaky tests.

Usage: node src/scout.mjs <testFile> <runs> <outFile>

Behaviour:
1. If any argument is missing, print the usage line and exit with code 2.
2. If <outFile> already exists, count its non-empty lines. That many runs are already done.
3. For each remaining run number, up to <runs>: use spawnSync(process.execPath, ["--test", testFile], { encoding: "utf8", timeout: 60000 }).
4. A run passed only if the exit status is 0.
5. Immediately after each run, append one JSON line to <outFile> with appendFileSync:
   {"run": number, "passed": boolean, "ms": number, "error": string}
   "error" is the last 500 characters of stdout plus stderr when the run failed, otherwise "".
6. At the end, read <outFile> and print: runs=<total> failed=<number failed>

Create the parent folder of <outFile> if it does not exist.
