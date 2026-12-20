import { AgentWorkflowRunner, OmegaRuntime, ProviderRegistry, ToolRegistry, defineWorkflow, inputStep, outputStep, tool, toolStep } from "@future-agi/omega-core";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { handleFinding, morningReport } from "./crew.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const scoutMjsPath = path.resolve(__dirname, "scout.mjs");

function usage() {
  console.log("Usage: node --env-file=.env src/night.mjs --target <dir> [--hours 6] [--parallel 4] [--runs 5] [--state .omega/night] [--log runs/night.jsonl] [--report reports/morning-report.md] [--max-files N] [--publish-repo owner/name] [--max-fixes 3] [--verify-runs 30] [--report-only] [--note \"text\"]");
}

const args = process.argv.slice(2);
let targetDir, hours = 6, parallel = 4, runs = 5, statePath = ".omega/night", logPath = "runs/night.jsonl", reportPath = "reports/morning-report.md", maxFiles;
let publishRepo, maxFixes = 3, verifyRuns = 30;
let reportOnly = false;
let noteText;

for (let i = 0; i < args.length; i++) {
  if (args[i] === "--target") targetDir = args[++i];
  else if (args[i] === "--hours") hours = Number.parseFloat(args[++i]);
  else if (args[i] === "--parallel") parallel = Number.parseInt(args[++i], 10);
  else if (args[i] === "--runs") runs = Number.parseInt(args[++i], 10);
  else if (args[i] === "--state") statePath = args[++i];
  else if (args[i] === "--log") logPath = args[++i];
  else if (args[i] === "--report") reportPath = args[++i];
  else if (args[i] === "--max-files") maxFiles = Number.parseInt(args[++i], 10);
  else if (args[i] === "--publish-repo") publishRepo = args[++i];
  else if (args[i] === "--max-fixes") maxFixes = Number.parseInt(args[++i], 10);
  else if (args[i] === "--verify-runs") verifyRuns = Number.parseInt(args[++i], 10);
  else if (args[i] === "--report-only") reportOnly = true;
  else if (args[i] === "--note") noteText = args[++i];
}

function buildFacts(state, cycles, note) {
  const resultsNotStable = {};
  for (const [file, res] of Object.entries(state.results)) {
    if (res.verdict !== "stable") {
      const { lastError, ...rest } = res;
      resultsNotStable[file] = rest;
    }
  }

  const stableFiles = Object.values(state.results).filter(r => r.verdict === "stable").length;
  const flakyFiles = Object.values(state.results).filter(r => r.verdict === "flaky").length;
  const brokenFiles = Object.values(state.results).filter(r => r.verdict === "broken").length;

  const facts = {
    cycles,
    filesChecked: Object.keys(state.results).length,
    testRuns: Object.values(state.results).reduce((acc, r) => acc + (r.runs || 0), 0),
    results: resultsNotStable,
    fixes: state.fixes || {},
    stableFiles,
    flakyFiles,
    brokenFiles,
    platform: process.platform,
    nodeVersion: process.version
  };
  if (note) {
    facts.note = note;
  }
  return facts;
}

if (reportOnly) {
  statePath = path.resolve(statePath);
  const stateFile = path.join(statePath, "state.json");
  if (!fs.existsSync(stateFile)) {
    console.error("Error: state.json is missing in state folder");
    process.exit(1);
  }
  let state;
  try {
    state = JSON.parse(fs.readFileSync(stateFile, "utf8"));
    state.fixes ||= {};
    state.results ||= {};
  } catch (e) {
    console.error("Error: failed to parse state.json");
    process.exit(1);
  }

  if (!args.includes("--log")) {
    logPath = "runs/report.jsonl";
  }
  logPath = path.resolve(logPath);
  reportPath = path.resolve(reportPath);

  fs.mkdirSync(path.dirname(logPath), { recursive: true });
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });

  const log = (event, data = {}) => {
    const line = JSON.stringify({ time: new Date().toISOString(), event, ...data });
    fs.appendFileSync(logPath, line + "\n");
    console.log(line);
  };

  log("report_only_start", { statePath });

  const facts = buildFacts(state, state.cycle || 0, noteText);

  await morningReport({
    reportPath,
    facts,
    log
  });

  log("report_only_done", { reportPath });
  process.exit(0);
}

if (!targetDir) {
  usage();
  process.exit(2);
}

targetDir = path.resolve(targetDir);
statePath = path.resolve(statePath);
logPath = path.resolve(logPath);
reportPath = path.resolve(reportPath);

fs.mkdirSync(statePath, { recursive: true });
fs.mkdirSync(path.dirname(logPath), { recursive: true });
fs.mkdirSync(path.dirname(reportPath), { recursive: true });

const log = (event, data = {}) => {
  const line = JSON.stringify({ time: new Date().toISOString(), event, ...data });
  fs.appendFileSync(logPath, line + "\n");
  console.log(line);
};

function atomicWrite(filePath, content) {
  const tmpPath = filePath + ".tmp";
  fs.writeFileSync(tmpPath, content);
  fs.renameSync(tmpPath, filePath);
}

function findTestFiles(dir, base) {
  let results = [];
  if (!fs.existsSync(dir)) return results;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (["node_modules", "fixtures", "utils", "wpt"].includes(entry.name)) continue;
      results = results.concat(findTestFiles(fullPath, base));
    } else if (entry.isFile() && (entry.name.endsWith(".js") || entry.name.endsWith(".mjs"))) {
      try {
        const content = fs.readFileSync(fullPath, "utf8");
        if (content.includes("node:test")) {
          results.push(path.relative(base, fullPath).replace(/\\/g, "/"));
        }
      } catch (e) {
        // Skip unreadable files
      }
    }
  }
  return results;
}

const testDir = path.join(targetDir, "test");
let allFiles = findTestFiles(testDir, targetDir).sort();
if (maxFiles !== undefined) {
  allFiles = allFiles.slice(0, maxFiles);
}

const stateFile = path.join(statePath, "state.json");
let state = { cycle: 0, nextIndex: 0, done: {}, results: {}, fixes: {} };
if (fs.existsSync(stateFile)) {
  try {
    state = JSON.parse(fs.readFileSync(stateFile, "utf8"));
    state.fixes ||= {};
  } catch (e) {
    log("error", { message: "Failed to read state file, using default state." });
  }
}

const checkpointFile = path.join(statePath, "checkpoint.json");

const scoutTool = tool({
  name: "scout",
  description: "runs tests in parallel",
  inputSchema: { batch: "string" },
  execute: async ({ batch }) => {
    log("step", { name: "scout" });
    const batchData = JSON.parse(batch);
    const promises = batchData.map(({ file, goal }) => {
      const outFile = path.join(statePath, "results", file.replace(/\//g, "__") + ".jsonl");
      fs.mkdirSync(path.dirname(outFile), { recursive: true });
      return new Promise((resolve) => {
        const env = { ...process.env };
        delete env.GEMINI_API_KEY;
        const child = spawn(process.execPath, [scoutMjsPath, file, String(goal), outFile], {
          cwd: targetDir,
          stdio: "ignore",
          env
        });
        child.on("exit", resolve);
      });
    });
    await Promise.all(promises);
    return { ok: true };
  }
});

const classifyTool = tool({
  name: "classify",
  description: "classifies test results",
  inputSchema: { batch: "string" },
  execute: async ({ batch }) => {
    log("step", { name: "classify" });
    const batchData = JSON.parse(batch);
    const results = {};
    for (const { file } of batchData) {
      const outFile = path.join(statePath, "results", file.replace(/\//g, "__") + ".jsonl");
      let failed = 0;
      let lastError = "";
      let actualRuns = 0;
      if (fs.existsSync(outFile)) {
        const content = fs.readFileSync(outFile, "utf8");
        const lines = content.split("\n").filter(l => l.trim());
        actualRuns = lines.length;
        for (const line of lines) {
          try {
            const data = JSON.parse(line);
            if (!data.passed) {
              failed++;
              if (!lastError) lastError = data.error || "Unknown error";
            }
          } catch {}
        }
      }
      const verdict = failed === 0 ? "stable" : (failed === actualRuns ? "broken" : "flaky");
      results[file] = { runs: actualRuns, failed, verdict, lastError };
    }
    return JSON.stringify(results);
  }
});

const reportTool = tool({
  name: "report",
  description: "generates markdown report",
  inputSchema: { batch: "string" },
  execute: async ({ batch }) => {
    log("step", { name: "report" });
    const currentResults = JSON.parse(await classifyTool.execute({ batch }));
    const mergedResults = { ...state.results, ...currentResults };
    
    const filesChecked = Object.keys(mergedResults).length;
    const testRuns = Object.values(mergedResults).reduce((acc, r) => acc + (r.runs || 0), 0);
    const flaky = Object.values(mergedResults).filter(r => r.verdict === "flaky").length;
    const broken = Object.values(mergedResults).filter(r => r.verdict === "broken").length;

    let report = `# Night Loop Report\n\n`;
    report += `- Files checked: ${filesChecked}\n`;
    report += `- Total test runs: ${testRuns}\n`;
    report += `- Flaky tests: ${flaky}\n`;
    report += `- Broken tests: ${broken}\n\n`;

    const flakyFiles = Object.entries(mergedResults).filter(([f, r]) => r.verdict === "flaky");
    report += `## Flaky Tests\n`;
    if (flakyFiles.length === 0) report += "None.\n";
    else {
      for (const [file, r] of flakyFiles) {
        report += `### ${file}\n`;
        report += `- failed ${r.failed} of ${r.runs}\n\n`;
        report += `\`\`\`\n${(r.lastError || "").slice(0, 300)}\n\`\`\`\n\n`;
      }
    }

    const brokenFiles = Object.entries(mergedResults).filter(([f, r]) => r.verdict === "broken");
    report += `\n## Broken Tests\n`;
    if (brokenFiles.length === 0) report += "None.\n";
    else {
      for (const [file, r] of brokenFiles) {
        report += `- ${file} (failed ${r.failed} of ${r.runs})\n`;
      }
    }

    atomicWrite(reportPath, report);
    return JSON.stringify(currentResults);
  }
});

const tools = new ToolRegistry();
tools.register(scoutTool);
tools.register(classifyTool);
tools.register(reportTool);

const runtime = new OmegaRuntime({ tools, providers: new ProviderRegistry() });
const runner = new AgentWorkflowRunner({ runtime, agents: [], onEvent: (event) => {
  if (event.kind === "workflow.checkpointed") {
    atomicWrite(checkpointFile, JSON.stringify(event.checkpoint));
  }
} });

const workflow = defineWorkflow({
  id: "night-cycle",
  name: "Night cycle",
  steps: [
    inputStep(),
    toolStep("scout", "scout", { arguments: { batch: "{{input.batch}}" } }),
    toolStep("classify", "classify", { arguments: { batch: "{{input.batch}}" } }),
    toolStep("report", "report", { arguments: { batch: "{{input.batch}}" } }),
    outputStep("final", { inputFrom: "nodes.report.content" })
  ]
}).workflow;

const startProcessTime = Date.now();
const endProcessTime = startProcessTime + (hours * 3600 * 1000);

log("start", { hours, files: allFiles.length, pid: process.pid });

const fixCheckpointFile = path.join(statePath, "fix-checkpoint.json");
if (fs.existsSync(fixCheckpointFile)) {
  try {
    const cp = JSON.parse(fs.readFileSync(fixCheckpointFile, "utf8"));
    if (cp.state?.input?.file && cp.nextNodeIds?.length > 0) {
      const file = cp.state.input.file;
      const res = state.results[file] || {};
      const outcome = await handleFinding({
        file, verdict: res.verdict, lastError: res.lastError, failed: res.failed, runs: res.runs,
        targetDir, statePath, log, publishRepo, verifyRuns
      });
      state.fixes[file] = { ...outcome, verdict: res.verdict };
      atomicWrite(stateFile, JSON.stringify(state));
      log("finding", outcome);
    }
  } catch (e) {
    log("error", { message: "Failed to resume fix checkpoint: " + e.message });
  }
}

let cyclesExecuted = 0;

async function stop(reason) {
  const facts = buildFacts(state, cyclesExecuted, noteText);

  await morningReport({
    reportPath,
    facts,
    log
  });

  log("stop", { reason, cycles: cyclesExecuted });
  process.exit(0);
}

while (Date.now() < endProcessTime) {
  if (allFiles.length === 0) {
    await stop("no tests found");
  }

  let batch;
  let checkpoint;
  let resumeMode = false;
  let skipWorkflow = false;

  if (cyclesExecuted === 0 && fs.existsSync(checkpointFile)) {
    try {
      checkpoint = JSON.parse(fs.readFileSync(checkpointFile, "utf8"));
      if (checkpoint.state?.input?.cycle === state.cycle) {
        if (checkpoint.nextNodeIds && checkpoint.nextNodeIds.length > 0) {
          resumeMode = true;
          batch = JSON.parse(checkpoint.state.input.batch);
          log("resume", { completedNodeIds: checkpoint.completedNodeIds, nextNodeIds: checkpoint.nextNodeIds });
        } else {
          skipWorkflow = true;
          batch = JSON.parse(checkpoint.state.input.batch);
        }
      } else {
        fs.unlinkSync(checkpointFile);
      }
    } catch (e) {
      if (fs.existsSync(checkpointFile)) fs.unlinkSync(checkpointFile);
    }
  }

  if (!batch) {
    const batchIndices = [];
    for (let i = 0; i < parallel; i++) {
      batchIndices.push((state.nextIndex + i) % allFiles.length);
    }
    batch = batchIndices.map(idx => ({ file: allFiles[idx], goal: (state.done[allFiles[idx]] || 0) + runs }));
  }

  const input = { cycle: state.cycle, batch: JSON.stringify(batch) };
  if (!resumeMode && !skipWorkflow) {
    log("cycle_start", { cycle: state.cycle, batch: batch.map(b => b.file) });
  }

  let cycleResult;
  const cycleStartTime = Date.now();
  try {
    if (resumeMode) {
      cycleResult = await runner.resume(workflow, { input }, { checkpoint });
    } else if (skipWorkflow) {
      const reportRes = await reportTool.execute({ batch: input.batch });
      cycleResult = { status: "succeeded", output: reportRes };
    } else {
      cycleResult = await runner.run(workflow, { input });
    }

    if (cycleResult.status === "succeeded") {
      const cycleOutput = JSON.parse(cycleResult.output);
      state.results = { ...state.results, ...cycleOutput };
      for (const { file, goal } of batch) {
        state.done[file] = goal;
      }
      state.nextIndex = (state.nextIndex + parallel) % allFiles.length;
      state.cycle += 1;
      atomicWrite(stateFile, JSON.stringify(state));
      if (fs.existsSync(checkpointFile)) fs.unlinkSync(checkpointFile);
      log("cycle_done", {
        cycle: input.cycle,
        results: cycleOutput,
        seconds: (Date.now() - cycleStartTime) / 1000
      });

      for (const [file, res] of Object.entries(cycleOutput)) {
        if ((res.verdict === "flaky" || res.verdict === "broken") && !state.fixes[file]) {
          const brokenCount = Object.values(state.fixes).filter(f => f.verdict === "broken").length;
          const isBroken = res.verdict === "broken";
          if (Object.keys(state.fixes).length < maxFixes && (!isBroken || brokenCount < 1)) {
            const outcome = await handleFinding({
              file, verdict: res.verdict, lastError: res.lastError, failed: res.failed, runs: res.runs,
              targetDir, statePath, log, publishRepo, verifyRuns
            });
            state.fixes[file] = { ...outcome, verdict: res.verdict };
            atomicWrite(stateFile, JSON.stringify(state));
            log("finding", outcome);
          }
        }
      }
    } else {
      const errorStep = (cycleResult.steps || []).find(s => s.error);
      throw new Error(errorStep ? JSON.stringify(errorStep.error) : "Workflow failed");
    }
  } catch (err) {
    log("error", { message: err.message });
    if (fs.existsSync(checkpointFile)) fs.unlinkSync(checkpointFile);
    state.nextIndex = (state.nextIndex + parallel) % allFiles.length;
    state.cycle += 1;
    atomicWrite(stateFile, JSON.stringify(state));
  }
  cyclesExecuted++;
}

await stop("timeout");
