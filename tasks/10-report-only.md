Fix two Morning Report problems from the real 6.5h run: the Reporter failed and the reason was not logged, and the Reporter was never told how many files were stable. Edit only src/crew.mjs and src/night.mjs. Keep the change small. Run `node --check` on both files, then stop. Do not run the program and do not commit.

src/crew.mjs, function morningReport:
1. Try these models in order, stop at the first success: `process.env.OMEGA_MODEL || "google:gemini-3.1-flash-lite"`, then `"google:gemini-3.5-flash-lite"`.
2. For each failed attempt (status not succeeded, or a thrown error) call `log("error", { message: "Morning report attempt failed", model: <model id>, reason: <error text, max 500 characters> })`.
3. If `facts.note` exists, put `> ` + facts.note and a blank line above the model's text in the report file. The code adds it, not the model.
4. Add these sentences to the reporter instructions: "Always state how many files were stable (stableFiles); never say that everything or the whole suite failed when stableFiles is above 0. Files that failed every run may be an environment problem on this platform; say that this is unproven."

src/night.mjs:
5. Build the report facts in one function used by both the normal stop and report-only mode. Add to the existing facts: stableFiles, flakyFiles, brokenFiles (counts by verdict in state.results), platform (process.platform), nodeVersion (process.version).
6. Add `--report-only` and `--note "text"`. With `--report-only`, `--target` is not required: read state.json from `--state`, call morningReport once with cycles = state.cycle and the note, write the log events `report_only_start` and `report_only_done` to `--log`, then exit 0. It must not run any test, must not create or change anything in the state folder, and must exit 1 with a message if state.json is missing. If `--log` was not given in this mode, use `runs/report.jsonl` so the night log is never appended to.
7. Add both options to the usage line.
