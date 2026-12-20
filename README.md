# Night Shift: Flaky Test Hunter

Built for the WeMakeDevs Night Shift hackathon.

## Problem
Tests that fail at random waste developer time. Overnight, agents repeat a project's tests, find the unreliable ones and try to fix them.

## Agents
- **Scout**: runs test files many times, records every run
- **Triage**: model: likely root cause
- **Fixer**: calls the Tirion coding agent on a new git branch
- **Verifier**: rejects deleted or skipped tests and raised timeouts, then needs every one of 30 runs to pass
- **Reporter**: writes reports/morning-report.md

Scout, classify and report run as one checkpointed workflow per batch. Triage -> Fixer -> Verifier is a second checkpointed workflow. The Verifier never merges.

## Workflow Flowchart

```mermaid
graph TD
    Scout --> Classify --> Report
    Report -->|flaky or broken test| Triage --> Fixer --> Verifier
    Verifier --> Reporter[Reporter: Morning Report]
```

## Requirements
- Node.js 22.18+
- Git
- Tirion
- A Gemini API key
- A dedicated clone of the target project with its dependencies installed (the crew runs git clean there)
- GitHub CLI only for --publish-repo

## Run
```bash
npm install
# create .env with GEMINI_API_KEY=your-key
node --env-file=.env src/night.mjs --target ../your-clone --hours 6
```

| Option | Default | Meaning |
|---|---|---|
| `--parallel` | 4 | test files run at the same time |
| `--runs` | 5 | runs added per file on each visit |
| `--max-fixes` | 3 | fix attempts per night (at most 1 for a broken test) |
| `--verify-runs` | 30 | runs a fix must pass |
| `--max-files` | all | limit the number of test files |
| `--publish-repo owner/name` | off | push the fix branch and open a pull request there |
| `--state`, `--log`, `--report` | `.omega/night`, `runs/night.jsonl`, `reports/morning-report.md` | where files are written |
| `--report-only`, `--note "text"` | off | rebuild the Morning Report from saved state without running tests (logs to `runs/report.jsonl` unless `--log` is given) |

## Restart Safety
After a kill, run the same command; it resumes from `.omega/night` without repeating finished runs.
To test on Windows: `taskkill /T /F /PID <pid from the "start" log line>`.

## Logs
`runs/night.jsonl` (one JSON event per line).

## Limits
- Only test files that use `node:test`
- A test that fails every time is reported as broken, not flaky
- Free model quotas limit how many fixes happen per night

## How It Was Built
The code in `src/` was written by Sonar's Tirion coding agent from the task files in `tasks/` (models: Gemini; early attempts used a local Ollama model). Claude Code (Anthropic) was also used: it planned the work, wrote the task files, ran Tirion, reviewed and tested the results, and set up the repository.

## Quality
Analyzed by SonarQube Cloud.

## License
MIT
