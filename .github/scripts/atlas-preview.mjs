#!/usr/bin/env node
// Post-build tool for the Atlas PR preview. Reads the output folder of
// .claude/skills/atlas/build.mjs (atlas.html, index.json, diffs.json, source.json).
//
//   node atlas-preview.mjs inline <dir> [--focus-latest]
//   node atlas-preview.mjs drift <dir> --model <model.json> --changed <name-status file> [--within <name-status file>]
//   node atlas-preview.mjs comment --drift <drift.json> --artifact-url <url> --sha <sha> [--artifact <name>]
//   node atlas-preview.mjs comment --failed <run url>
//   node atlas-preview.mjs check-model <model.json>
//   node atlas-preview.mjs dispatch-context <drift.json> [--max-chars N]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const MARKER = "<!-- atlas-preview -->";
const FOCUS_TAG = "/*atlas-preview:focus*/";
// Waits until the viewer has drawn the timeline, then selects the newest commit (the pull request's merge) and
// opens the boxes it changed. DATA (the embedded model), setSpan and openChanges are globals of the viewer's
// classic scripts; its other names, such as D, are block-scoped and not reachable from here.
const FOCUS_SCRIPT = `<script>${FOCUS_TAG}(function focus(tries) {
  var n = (typeof DATA !== "undefined" && DATA && DATA.history && DATA.history.commits) ? DATA.history.commits.length : 0;
  var ready = n && document.querySelector("#ticks button") && document.querySelector(".n");
  if (!ready) { if (tries < 100) setTimeout(function () { focus(tries + 1); }, 100); return; }
  setSpan(n - 1, n - 1, "c");
  openChanges();
})(0);</script>`;

const dataUrl = (file) => "data:application/json;base64," + fs.readFileSync(file).toString("base64");

export function inline(dir, { focusLatest = false } = {}) {
  const page = path.join(dir, "atlas.html");
  let html = fs.readFileSync(page, "utf8");
  for (const name of ["diffs.json", "source.json"]) {
    const file = path.join(dir, name);
    if (!fs.existsSync(file)) continue;
    const ref = JSON.stringify(name);
    if (!html.includes(ref)) {
      if (html.includes("data:application/json;base64,")) continue;
      throw new Error(`${page} does not reference ${name}`);
    }
    html = html.split(ref).join(JSON.stringify(dataUrl(file)));
  }
  if (focusLatest && !html.includes(FOCUS_TAG)) {
    const end = html.lastIndexOf("</body>");
    html = end === -1 ? html + FOCUS_SCRIPT : html.slice(0, end) + FOCUS_SCRIPT + html.slice(end);
  }
  fs.writeFileSync(page, html);
}

const entries = (nameStatus) => nameStatus.split("\n").map((line) => line.split("\t")).filter(([status]) => status);

// `git diff --name-status -M` lines -> paths that are new on this side (added, copied, or renamed to).
export function newPaths(nameStatus) {
  const out = [];
  for (const [status, ...paths] of entries(nameStatus)) {
    if (status === "A") out.push(paths[0]);
    else if (/^[RC]\d*$/.test(status)) out.push(paths[1]);
  }
  return out;
}

// `git diff --name-status -M` lines -> paths that are gone on this side (deleted, or renamed from).
export function removedPaths(nameStatus) {
  const out = [];
  for (const [status, ...paths] of entries(nameStatus)) {
    if (status === "D" || /^R\d*$/.test(status)) out.push(paths[0]);
  }
  return out;
}

// The builder's glob (.claude/skills/atlas/build.mjs, globRe).
const globRe = (g) => new RegExp("^" + g.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*\*\/?/g, "\u0000").replace(/\*/g, "[^/]*").replace(/\?/g, "[^/]").replace(/\u0000/g, ".*") + "$");

export const isOther = (id) => typeof id === "string" && /^other(-|$)/.test(id);

// A group is reported empty only if this change removed a path its globs match: a group that was empty before stays
// out of the report. With `within`, lines whose paths the pull request itself did not change are ignored.
export function drift({ index, model, nameStatus, within }) {
  if (within !== undefined) {
    const own = new Set(entries(within).flatMap(([, ...paths]) => paths));
    nameStatus = entries(nameStatus).filter(([, ...paths]) => paths.some((p) => own.has(p))).map((e) => e.join("\t")).join("\n");
  }
  const other = newPaths(nameStatus).filter((p) => isOther(index[p])).sort();
  const removed = removedPaths(nameStatus);
  const owning = new Set(Object.values(index));
  const emptyGroups = [];
  (function walk(n) {
    if (Array.isArray(n.paths) && !isOther(n.id) && !owning.has(n.id) &&
      n.paths.some((g) => { const re = globRe(g); return removed.some((p) => re.test(p)); })) emptyGroups.push(n.id);
    for (const c of n.children || []) walk(c);
  })(model.root);
  return { other, emptyGroups };
}

// The drift agent's dispatch input is refused above 4000 characters: drop trailing Other paths, then trailing
// empty groups, until the JSON fits, and say so.
export function dispatchContext(d, maxChars = 4000) {
  const out = { other: [...d.other], emptyGroups: [...d.emptyGroups] };
  let size = JSON.stringify(out).length;
  if (size <= maxChars) return JSON.stringify(out);
  out.truncated = true;
  size += ',"truncated":true'.length;
  for (const a of [out.other, out.emptyGroups]) {
    while (size > maxChars && a.length) size -= JSON.stringify(a.pop()).length + (a.length ? 1 : 0);
  }
  return JSON.stringify(out);
}

// The builder scans model.repo (relative to the model, "~" = $HOME). A pull request's model must not point it
// outside its own checkout, or the trusted pull_request_target job would publish host files.
export function checkModel(model) {
  const problems = [];
  if (model.repo !== undefined && model.repo !== "..") problems.push(`model.repo must be absent or ".." (got ${JSON.stringify(model.repo)})`);
  if (!model.root || typeof model.root !== "object" || typeof model.root.id !== "string") problems.push("model.root.id is missing");
  // The builder writes the name unescaped into the page's <title>.
  if (model.name !== undefined && (typeof model.name !== "string" || /[<>&]/.test(model.name))) problems.push("model.name must be plain text without <, > or &");
  return problems;
}

const LIST_CAP = 20;
const escapeHtml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
// <code> rather than a backtick code span: a backtick in a file name would end the span.
const list = (items) => items.slice(0, LIST_CAP).map((x) => `- <code>${escapeHtml(x)}</code>`).join("\n") + (items.length > LIST_CAP ? `\n- … and ${items.length - LIST_CAP} more` : "");

export function comment({ drift: d, artifactUrl, artifact = "atlas preview", sha, failed }) {
  if (failed) return `${MARKER}\n### Atlas preview\n\nThe map for this pull request could not be built. See the [workflow run](${failed}).\n`;
  let body = `${MARKER}\n### Atlas preview\n\nMap of this pull request at \`${sha.slice(0, 7)}\`: **[download ${artifact}](${artifactUrl})**, unzip it and open \`atlas.html\`. ` +
    "It opens with this pull request's change selected; double-click a changed file to read its diff.\n";
  if (d.other.length) body += `\n**${d.other.length} new file${d.other.length === 1 ? "" : "s"} in Other** (not yet in a meaningful group). Run the \`atlas-refresh\` skill to place ${d.other.length === 1 ? "it" : "them"}:\n\n${list(d.other)}\n`;
  if (d.emptyGroups.length) body += `\n**Groups that no longer own files:**\n\n${list(d.emptyGroups)}\n`;
  return body;
}

function arg(args, name) {
  const i = args.indexOf(name);
  if (i === -1 || i + 1 >= args.length) return undefined;
  return args[i + 1];
}

function main(argv) {
  const [cmd, ...args] = argv;
  if (cmd === "inline") {
    inline(args[0], { focusLatest: args.includes("--focus-latest") });
  } else if (cmd === "drift") {
    const index = JSON.parse(fs.readFileSync(path.join(args[0], "index.json"), "utf8"));
    const model = JSON.parse(fs.readFileSync(arg(args, "--model"), "utf8"));
    const nameStatus = fs.readFileSync(arg(args, "--changed"), "utf8");
    const withinFile = arg(args, "--within");
    const within = withinFile === undefined ? undefined : fs.readFileSync(withinFile, "utf8");
    process.stdout.write(JSON.stringify(drift({ index, model, nameStatus, within })) + "\n");
  } else if (cmd === "comment") {
    const failed = arg(args, "--failed");
    const d = failed ? null : JSON.parse(fs.readFileSync(arg(args, "--drift"), "utf8"));
    process.stdout.write(comment({ drift: d, artifactUrl: arg(args, "--artifact-url"), artifact: arg(args, "--artifact"), sha: arg(args, "--sha") || "", failed }));
  } else if (cmd === "check-model") {
    const problems = checkModel(JSON.parse(fs.readFileSync(args[0], "utf8")));
    for (const p of problems) process.stderr.write(`::error::${p}\n`);
    if (problems.length) process.exitCode = 1;
  } else if (cmd === "dispatch-context") {
    const maxChars = arg(args, "--max-chars");
    process.stdout.write(dispatchContext(JSON.parse(fs.readFileSync(args[0], "utf8")), maxChars === undefined ? 4000 : Number(maxChars)));
  } else {
    process.stderr.write("usage: atlas-preview.mjs inline|drift|comment|check-model|dispatch-context …\n");
    process.exitCode = 2;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
