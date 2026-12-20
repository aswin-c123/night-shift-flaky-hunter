Fix a bug in src/night.mjs. Read it once, make the edits, run node --check src/night.mjs, stop. No experiments.

Bug: every cycle logs  error "[object Object]" is not valid JSON
Cause: in Omega, a tool's return value is passed on as it is. { content: "..." } stays an object, so nodes.report.content is that object, not a string.

Fix:
1. classifyTool.execute must return the JSON string itself: return JSON.stringify(results);
2. reportTool must use it directly: const currentResults = JSON.parse(await classifyTool.execute({ batch }));
3. reportTool.execute must return the string: return JSON.stringify(currentResults);
4. In the skipWorkflow branch use: cycleResult = { status: "succeeded", output: reportRes };
