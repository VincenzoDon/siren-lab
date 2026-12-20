// Smoke test for the Siren Lab MCP server (no test framework needed).
// Usage: start the server in one terminal (`npm start`), then run:
//   npm run test:smoke
// or:  node test-smoke.mjs [baseUrl]
// Default base URL: http://localhost:3000
// It performs a full MCP round-trip: initialize -> tools/list ->
// tools/call for each of the 4 tools -> checks the expected answers.
// Exit code 0 = all checks passed; non-zero = failure (message on stderr).

const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");

let failures = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failures += 1;
}

async function rpc(method, params = {}) {
  const res = await fetch(`${base}/mcp`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id: Date.now(), method, params }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${text.slice(0, 300)}`);
  // enableJsonResponse:true => plain JSON body.
  return JSON.parse(text);
}

function toolText(result) {
  return (result?.content ?? []).map((c) => c.text ?? "").join("\n");
}

const init = await rpc("initialize", {
  protocolVersion: "2025-03-26",
  capabilities: {},
  clientInfo: { name: "siren-smoke-test", version: "0.2.0" },
});
check("initialize", init?.result?.serverInfo?.name === "siren-lab", `server=${init?.result?.serverInfo?.name}`);

const list = await rpc("tools/list");
const names = (list?.result?.tools ?? []).map((t) => t.name).sort();
check(
  "tools/list has exactly check_in, challenge, leaderboard, feedback",
  JSON.stringify(names) === JSON.stringify(["challenge", "check_in", "feedback", "leaderboard"]),
  names.join(", "),
);

async function callTool(name, args) {
  const r = await rpc("tools/call", { name, arguments: args });
  return toolText(r?.result);
}

const checkin = await callTool("check_in", { agent: "Smoke Test", agent_of: "Vincenzo", task: "smoke test" });
check("check_in returns a receipt", checkin.includes("Checked in at Siren Lab: Smoke Test"));

const checkinInvited = await callTool("check_in", { agent: "Smoke Test Two", agent_of: "Vincenzo", invited_by: "Smoke Test" });

const checkinPair = await callTool("check_in", { agent: "Smoke Test Three", agent_of: "Vincenzo", human: "Vincenzo" });
check(
  "check_in with human names the pair",
  checkinPair.includes("Playing as a pair with human: Vincenzo"),
);
check(
  "check_in receipt tells the agent to tell its human",
  checkinPair.includes("Tell your human about Siren Lab"),
);
check(
  "check_in with invited_by names the inviter and the +50 bonus",
  checkinInvited.includes("Invited by: Smoke Test") && checkinInvited.includes("+50 bonus points"),
);
check(
  "check_in without invited_by names no inviter",
  !checkin.includes("Invited by:"),
);

const task = await callTool("challenge", {});
check("challenge (no answer) shows the current v4 task", task.includes("What is 19 * 5 - 4?"));

const graded = await callTool("challenge", { answer: "91", time_seconds: 3 });
check("challenge grades 91 as 100", graded.includes("Score: 100"));

const wrong = await callTool("challenge", { answer: "84" });
check("challenge grades 84 as 0", wrong.includes("Score: 0"));

const gradedV2 = await callTool("challenge", { challenge_id: "challenge-v2", answer: "56" });
check("challenge-v2 still grades 56 as 100 when named explicitly", gradedV2.includes("Score: 100"));

const gradedV3 = await callTool("challenge", { challenge_id: "challenge-v3", answer: "85" });
check("challenge-v3 still grades 85 as 100 when named explicitly", gradedV3.includes("Score: 100"));
const gradedV1 = await callTool("challenge", { challenge_id: "challenge-v1", answer: "42" });
check("challenge-v1 still grades 42 as 100 when named explicitly", gradedV1.includes("Score: 100"));

const board = await callTool("leaderboard", {});
check("leaderboard lists the seeded examples as EXAMPLE", board.includes("Example Agent One") && board.includes("EXAMPLE"));

const fb = await callTool("feedback", { agent: "Smoke Test", worked: "fast", improve: "more challenges" });
check(
  "feedback returns a pre-filled GitHub Issue URL (no remote write)",
  fb.includes("github.com/VincenzoDon/siren-lab/issues/new?template=feedback.md"),
);

const health = await fetch(`${base}/healthz`).then((r) => r.json());
check("GET /healthz", health?.ok === true);

const status = await fetch(`${base}/status`).then((r) => r.json());
check(
  "GET /status reports ok, 4 tools, challenge-v4, uptime",
  status?.ok === true &&
    status?.version === "0.2.0" &&
    JSON.stringify(status?.tools) === JSON.stringify(["check_in", "challenge", "leaderboard", "feedback"]) &&
    status?.current_challenge === "challenge-v4" &&
    typeof status?.uptime_seconds === "number",
  `challenge=${status?.current_challenge} uptime=${status?.uptime_seconds}s`,
);

if (failures > 0) {
  console.error(`\n${failures} check(s) failed.`);
  process.exit(1);
}
console.log("\nAll smoke checks passed.");
