Two jobs. No experiments. Do not commit.

Job 1. In src/night.mjs, at most ONE file with verdict "broken" may be handled per state (count entries in state.fixes whose verdict is "broken"). Store verdict in each state.fixes entry: state.fixes[file] = { ...outcome, verdict }. Flaky files keep the existing max-fixes limit, which also counts the broken one. Read src/night.mjs once, edit, run node --check src/night.mjs.

Job 2. Create README.md (about 80 lines, plain English, only the facts below, no invented features or results):
- Title: Night Shift: Flaky Test Hunter. Built for the WeMakeDevs Night Shift hackathon.
- Problem: tests that fail at random waste developer time. Overnight, agents repeat a project's tests, find the unreliable ones and try to fix them.
- Agents (Omega, @future-agi/omega-core): Scout (runs test files many times, records every run), Triage (model: likely root cause), Fixer (calls the Tirion coding agent on a new git branch), Verifier (rejects deleted or skipped tests and raised timeouts, then needs every one of 30 runs to pass), Reporter (writes reports/morning-report.md). Scout, classify and report run as one checkpointed workflow per batch. Triage -> Fixer -> Verifier is a second checkpointed workflow. The Verifier never merges.
- A mermaid flowchart of that hand-off.
- Requirements: Node.js 22.18+, Git, Tirion, a Gemini API key, a dedicated clone of the target project with its dependencies installed (the crew runs git clean there). GitHub CLI only for --publish-repo.
- Run: npm install ; create .env with GEMINI_API_KEY=your-key ; node --env-file=.env src/night.mjs --target <clone> --hours 6 . List the options from the usage line in src/night.mjs.
- Restart safety: after a kill, run the same command; it resumes from .omega/night without repeating finished runs. To test on Windows: taskkill /T /F /PID <pid from the "start" log line>.
- Logs: runs/night.jsonl (one JSON event per line).
- Limits: only test files that use node:test; a test that fails every time is reported as broken, not flaky; free model quotas limit how many fixes happen per night.
- How it was built: the code in src/ was written by Sonar's Tirion coding agent from the task files in tasks/ (models: Gemini; early attempts used a local Ollama model). Claude Code (Anthropic) was also used: it planned the work, wrote the task files, ran Tirion, reviewed and tested the results, and set up the repository.
- Quality: analyzed by SonarQube Cloud.
- License: MIT.
