#!/usr/bin/env node
// Claude Code hook for Atlas. Records what each Claude turn changed, then rebuilds the page.
//   UserPromptSubmit -> `turn-hook.mjs start`: snapshot the working tree, remember the prompt.
//   Stop             -> `turn-hook.mjs stop`:  snapshot again; if anything changed, keep both snapshots
//                       under refs/atlas/turns/<id>/{a,b} and log the turn in .git/atlas/turns.jsonl.
//                       Rebuild the page (in the background) when a turn changed files or HEAD moved.
// Snapshots are git trees written through a private index, so the real index, branch and stash are untouched,
// and edits made any way (Edit, Write, Bash, moves) are caught. Only repos with .atlas/model.json are recorded, and
// only once /atlas (build.mjs) has run in this clone: it leaves .git/atlas/enabled, which cloning never copies.
// Prints nothing (UserPromptSubmit output would reach Claude) and always exits 0.
import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

try { main(); } catch { /* never get in the way */ }
process.exit(0);

function main() {
  const ev = process.argv[2];
  let j = {};
  try { j = JSON.parse(fs.readFileSync(0, "utf8") || "{}"); } catch {}
  const cwd = j.cwd || process.cwd();
  const run = (dir, a, env) => {
    const r = spawnSync("git", ["-C", dir, ...a], { env: { ...process.env, ...env }, encoding: "utf8", timeout: 8000 });
    return r.status === 0 ? r.stdout.trim() : null;
  };
  const top = run(cwd, ["rev-parse", "--show-toplevel"]); if (!top) return;
  const model = path.join(top, ".atlas", "model.json"); if (!fs.existsSync(model)) return;
  const git = (a, env) => run(top, a, env);
  const gdir = path.resolve(top, git(["rev-parse", "--git-dir"]) || ".git");
  const dir = path.join(gdir, "atlas"); if (!fs.existsSync(path.join(dir, "enabled"))) return;
  const sid = String(j.session_id || "session").replace(/[^\w-]/g, "").slice(0, 64) || "session";
  const stateF = path.join(dir, `turn-${sid}.json`);

  const snapshot = () => {
    const idx = path.join(dir, `index-${sid}`);
    // Start from the real index: only changed files get re-read. Keep its mtime too: git trusts a cached entry
    // unless it is as new as the index file, so a fresh mtime would hide a same-size edit made in the same second
    // as the last index write.
    try {
      const real = path.join(gdir, "index");
      fs.copyFileSync(real, idx);
      try { const s = fs.statSync(real); fs.utimesSync(idx, s.atime, s.mtime); } catch {}
    } catch {}
    const env = { GIT_INDEX_FILE: idx };
    if (git(["add", "-A", "--", ".", ":(exclude).atlas"], env) == null) return null;
    return git(["write-tree"], env);
  };
  const head = () => git(["rev-parse", "-q", "--verify", "HEAD"]) || "";

  if (ev === "start") {
    const a = snapshot(); if (!a) return;
    const prompt = String(j.prompt || "").replace(/\s+/g, " ").trim().slice(0, 500);
    // Who made the turn: Claude Code sends no name; other hosts (the Pi extension) pass "agent".
    const agent = String(j.agent || "").replace(/[^\w .-]/g, "").trim().slice(0, 24) || undefined;
    fs.writeFileSync(stateF, JSON.stringify({ a, prompt, agent, started: new Date().toISOString(), head: head() }));
    return;
  }
  if (ev !== "stop") return;
  let st; try { st = JSON.parse(fs.readFileSync(stateF, "utf8")); } catch { return; }
  const b = snapshot(); if (!b) return;
  const h = head();
  const changed = b !== st.a;
  if (changed) {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    git(["update-ref", `refs/atlas/turns/${id}/a`, st.a]);
    git(["update-ref", `refs/atlas/turns/${id}/b`, b]);
    fs.appendFileSync(path.join(dir, "turns.jsonl"), JSON.stringify({ id, session: sid, t: new Date().toISOString(), started: st.started, prompt: st.prompt, ...(st.agent ? { agent: st.agent } : {}), a: st.a, b }) + "\n");
  }
  if (changed || h !== st.head) {
    const build = path.join(path.dirname(fileURLToPath(import.meta.url)), "build.mjs");
    spawn(process.execPath, [build, model], { cwd: top, detached: true, stdio: "ignore", env: { ...process.env, ATLAS_HOOK: "1" } }).unref();
  }
  // a turn that continues (another Stop for the same prompt) counts from here
  fs.writeFileSync(stateF, JSON.stringify({ ...st, a: b, head: h }));
}
