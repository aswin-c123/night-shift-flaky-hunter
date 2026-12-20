Create one new file: src/night.mjs (ES module). Also read src/scout.mjs. Do not read node_modules; the API you need is below.

# Purpose
An unattended night loop on the Omega agent framework. It hunts flaky tests in another project, saves progress, and after being killed it continues without repeating finished work.

# Usage
node --env-file=.env src/night.mjs --target <dir> [--hours 6] [--parallel 4] [--runs 5] [--state .omega/night] [--log runs/night.jsonl] [--report reports/morning-report.md] [--max-files N]
Resolve --state, --log and --report to absolute paths. Missing --target: print usage, exit 2.

# Test files
All files ending .js or .mjs under <target>/test (recursive) whose content includes "node:test".
Skip folders named node_modules, fixtures, utils, wpt. Sort them. Keep paths relative to <target>, with forward slashes. --max-files keeps only the first N.

# State file <state>/state.json
{ "cycle": number, "nextIndex": number, "done": { "<file>": runsCompleted }, "results": { "<file>": { "runs", "failed", "verdict" } } }
Write every file atomically: write to <name>.tmp then fs.renameSync.

# One cycle = one Omega workflow
The batch is the next <parallel> files from nextIndex (wrap around the list). For each file the goal is done[file] (or 0) + runs.
Workflow input: { cycle, batch: JSON.stringify([{ file, goal }]) }.
Steps: input -> tool "scout" -> tool "classify" -> tool "report" -> output.

- scout: for all batch files in parallel, run child processes: spawn(process.execPath, [absolute path of src/scout.mjs, file, String(goal), outFile], { cwd: target, stdio: "ignore" }) and await exit. outFile = <state>/results/<file with / replaced by __>.jsonl. scout.mjs already counts existing lines and only runs what is missing, so re-running this step after a crash is safe.
- classify: for each batch file read its jsonl (ignore unparsable lines). failed = lines with passed false. verdict: failed 0 -> "stable"; failed === runs -> "broken"; otherwise "flaky". Return the results as JSON text.
- report: write the report file in Markdown: totals (files checked, test runs, flaky, broken), then a list of flaky files with "failed X of Y" and the last error (first 300 characters, in a code block), then a list of broken files. If there are none, say so plainly. Use stored results from state merged with this cycle's results.

# Omega API (package "@future-agi/omega-core")
import { AgentWorkflowRunner, OmegaRuntime, ProviderRegistry, ToolRegistry, defineWorkflow, inputStep, outputStep, tool, toolStep } from "@future-agi/omega-core";

const scout = tool({ name: "scout", description: "...", inputSchema: { batch: "string" }, execute: async ({ batch }) => ({ ok: true }) });
const tools = new ToolRegistry(); tools.register(scout);
const runtime = new OmegaRuntime({ tools, providers: new ProviderRegistry() });
const runner = new AgentWorkflowRunner({ runtime, agents: [], onEvent });
const workflow = defineWorkflow({ id: "night-cycle", name: "Night cycle", steps: [
  inputStep(),
  toolStep("scout", "scout", { arguments: { batch: "{{input.batch}}" } }),
  toolStep("classify", "classify", { arguments: { batch: "{{input.batch}}" } }),
  toolStep("report", "report", { arguments: { batch: "{{input.batch}}" } }),
  outputStep("final", { inputFrom: "nodes.report.content" })
] }).workflow;
const result = await runner.run(workflow, { input });            // result.status === "succeeded", result.steps[i].nodeId / .error
const result2 = await runner.resume(workflow, { input }, { checkpoint });

Checkpoints: onEvent(event) gets event.kind === "workflow.checkpointed" with event.checkpoint (it has .phase, .superstep, .nextNodeIds, .completedNodeIds, .state.input). Save event.checkpoint to <state>/checkpoint.json atomically.

# Restart rules (very important)
On start, if checkpoint.json exists:
- if checkpoint.state.input.cycle === state.cycle and nextNodeIds is not empty: resume that cycle with runner.resume and log event "resume" with completedNodeIds and nextNodeIds;
- if it has the same cycle and nextNodeIds is empty: just finish the bookkeeping below;
- if its cycle differs: delete it.
After a cycle succeeds: update results, set done[file] = goal, advance nextIndex, cycle += 1, save state.json, then delete checkpoint.json.

# Log file (JSON lines, append with fs.appendFileSync, never overwrite)
Every line: { "time": ISO string, "event": string, ...data }.
Events: "start" (hours, files, pid), "resume", "cycle_start" (cycle, batch files), "step" (from onEvent when a step finishes is not needed; instead log one inside each tool: step name, cycle if known), "cycle_done" (cycle, per-file failed/runs/verdict, seconds), "error" (message), "stop" (reason, cycles).
Also print each logged line to stdout.

# Main loop
Run cycles until --hours have passed since this process started, then log "stop" and exit 0.
If a cycle throws or does not succeed: log "error", delete checkpoint.json, advance nextIndex and cycle anyway, and continue. The loop must never crash on a bad cycle.

After writing, run: node --check src/night.mjs

# Save requests (strict)
Do not explore, do not run experiments, do not read other files. Read at most src/scout.mjs once. Then write src/night.mjs with one write_file call, run node --check src/night.mjs once, and stop.
