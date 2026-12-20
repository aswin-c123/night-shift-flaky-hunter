Fix three safety bugs in handleFinding in src/crew.mjs. Read it once, edit, run node --check src/crew.mjs, stop. Do not commit. No experiments.

1. DATA LOSS: the finally block runs "git checkout -f" and "git clean -fd" even when we returned early because the target had uncommitted changes. Fix: add "let mayClean = false;" before try. Set mayClean = true only after the clean-tree check passed, or when resuming from a valid checkpoint. In finally, run checkout, clean and delete the checkpoint only if mayClean is true.

2. WRONG BASE ON RESUME: after a crash HEAD is the fix branch, so "git rev-parse" gives the wrong base. Fix: declare "let base" before try; load and validate the checkpoint first; then base = checkpoint ? checkpoint.state.input.base : (current branch from git rev-parse). If base starts with "nightshift/", return status "error" with reason "target is on a fix branch". On resume use input = checkpoint.state.input.

3. FALSE SUCCESS: delete the early return "if (publishRepo && !GH) return { status: 'fixed' ... }". Instead, inside the verify tool, only run gh if GH is not null; if publishRepo is set and GH is null, add ". gh not found, no pull request" to reason.
