SonarQube fails the quality gate with 9 findings in src/crew.mjs:
"Make sure the PATH variable only contains fixed, unwriteable directories." (programs started by bare name: git, gh, tirion).

Fix src/crew.mjs so every program is started by an absolute path. Read it once, edit, run node --check src/crew.mjs, stop. Do not commit. No experiments.

- Add a helper findProgram(envName, candidates): return process.env[envName] if it is set, else the first candidate path that exists (fs.existsSync), else null.
- const GIT = findProgram("GIT_BIN", ["C:\\Program Files\\Git\\cmd\\git.exe", "/usr/bin/git", "/usr/local/bin/git"]);
- const GH = findProgram("GH_BIN", ["C:\\Program Files\\GitHub CLI\\gh.exe", "/usr/bin/gh", "/usr/local/bin/gh"]);
- const TIRION = findProgram("TIRION_BIN", [path.join(process.env.LOCALAPPDATA || "", "Programs", "tirion", "tirion.exe"), path.join(process.env.HOME || "", ".local", "bin", "tirion"), "/usr/local/bin/tirion"]);
- Use GIT, GH and TIRION in every spawn and spawnSync call. No call may pass the string "git", "gh" or "tirion".
- At the start of handleFinding, if GIT or TIRION is null, return status "error" with a clear reason. If publishRepo is set and GH is null, keep status "fixed" and say in reason that gh was not found.
