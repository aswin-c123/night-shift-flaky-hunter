Fix bugs in src/crew.mjs (and one line in src/night.mjs). Read src/crew.mjs once, edit, run node --check on both files, stop. Do not commit. No experiments.

1. Verifier runs the test only once. scout.mjs takes the TOTAL number of runs and skips runs already in the file, so calling it repeatedly with "1" does nothing after the first call. Replace the loop: call scout.mjs ONE time with String(verifyRuns) (async spawn, await exit, handle "error"). Then read the jsonl, count lines and failed lines. If the number of lines is less than verifyRuns, or any line has passed false: status "rejected", reason "still failed F of N". On success the reason is "passed N of N runs".

2. Resume uses the wrong base branch, because HEAD is the fix branch after a crash. Put base into the workflow input: input = { file, error, base }. When resuming, use checkpoint.state.input (file, error, base) as input and base. Only resume if checkpoint.state.input.file === file and nextNodeIds is not empty; otherwise delete the checkpoint and start fresh.

3. After an error, the target stays on the fix branch with half-made changes. In a finally block around the workflow (once base is known): git checkout -f base, git clean -fd, and delete the checkpoint file. A killed process never reaches finally, so resume still works. This runs only after the clean-tree check passed, so nothing from anyone else is lost. Remove the other checkout calls inside the tools.

4. New files made by the fix are missing from the diff. Run `git add -A` first, then diff with `git diff --cached <base>`; if HEAD already contains commits beyond base, `git diff --cached <base>` still includes them. Commit what is staged.

Also:
- child.on("error", () => resolve(null)) for the Tirion process, so a missing binary cannot crash the loop.
- handleFinding always returns { file, status, reason, prUrl }. prUrl is the trimmed stdout of gh pr create when it succeeds. If git push or gh fails, keep status "fixed" and add that to reason.
- The pull request body says: "Before: failed F of R runs. After: passed N of N runs. Fix written by Tirion, checked by Night Shift."
- In src/night.mjs, after loading state.json add: state.fixes ||= {};
