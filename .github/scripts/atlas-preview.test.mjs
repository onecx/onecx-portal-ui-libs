import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { inline, newPaths, drift, comment, checkModel, MARKER } from "./atlas-preview.mjs";

function buildDir({ diffs = { a: 1 }, source = { "x.ts": "code" } } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "atlas-preview-"));
  const data = { history: { diffs: diffs ? "diffs.json" : null, commits: [] }, source: source ? "source.json" : null };
  fs.writeFileSync(path.join(dir, "atlas.html"), `<html><body><script>const DATA=${JSON.stringify(data)}</script><script>/* viewer */</script></body></html>`);
  if (diffs) fs.writeFileSync(path.join(dir, "diffs.json"), JSON.stringify(diffs));
  if (source) fs.writeFileSync(path.join(dir, "source.json"), JSON.stringify(source));
  return dir;
}
const pageData = (dir) => JSON.parse(fs.readFileSync(path.join(dir, "atlas.html"), "utf8").match(/const DATA=(\{.*?\})<\/script>/)[1]);
const decode = (url) => JSON.parse(Buffer.from(url.replace("data:application/json;base64,", ""), "base64").toString());

test("inline embeds diffs and source as data URLs", () => {
  const dir = buildDir();
  inline(dir);
  const d = pageData(dir);
  assert.deepEqual(decode(d.history.diffs), { a: 1 });
  assert.deepEqual(decode(d.source), { "x.ts": "code" });
  assert.ok(!fs.readFileSync(path.join(dir, "atlas.html"), "utf8").includes('"diffs.json"'));
});

test("inline leaves a page without diffs or source alone", () => {
  const dir = buildDir({ diffs: null, source: null });
  inline(dir);
  assert.equal(pageData(dir).history.diffs, null);
});

test("focus-latest injects the focus script once, before </body>", () => {
  const dir = buildDir();
  inline(dir, { focusLatest: true });
  inline(dir, { focusLatest: true });
  const html = fs.readFileSync(path.join(dir, "atlas.html"), "utf8");
  assert.equal(html.split("atlas-preview:focus").length - 1, 1);
  assert.ok(html.indexOf("atlas-preview:focus") < html.indexOf("</body>"));
  assert.ok(html.indexOf("/* viewer */") < html.indexOf("atlas-preview:focus"));
});

test("newPaths keeps added, renamed-to and copied-to paths only", () => {
  const ns = ["A\tnew.ts", "M\tchanged.ts", "D\tgone.ts", "R087\told.ts\tmoved.ts", "C100\tsrc.ts\tcopy.ts", ""].join("\n");
  assert.deepEqual(newPaths(ns), ["new.ts", "moved.ts", "copy.ts"]);
});

const model = { root: { id: "world", children: [
  { id: "app", children: [
    { id: "core", paths: ["src/core/**"] },
    { id: "legacy", paths: ["src/legacy/**"] },
    { id: "other-app", paths: ["src/**"] },
  ] },
] } };

test("drift lists new files that landed in Other and groups that own nothing", () => {
  const index = { "src/core/a.ts": "core", "src/new/b.ts": "other-app", "src/new/c.ts": "other-app" };
  const nameStatus = "A\tsrc/new/b.ts\nM\tsrc/new/c.ts\nA\tsrc/core/a.ts";
  assert.deepEqual(drift({ index, model, nameStatus }), { other: ["src/new/b.ts"], emptyGroups: ["legacy"] });
});

test("drift ignores an empty Other group", () => {
  const index = { "src/core/a.ts": "core", "src/legacy/l.ts": "legacy" };
  assert.deepEqual(drift({ index, model, nameStatus: "" }), { other: [], emptyGroups: [] });
});

test("comment links the artifact and lists drift", () => {
  const body = comment({ drift: { other: ["src/new/b.ts"], emptyGroups: ["legacy"] }, artifactUrl: "https://x/artifacts/1", artifact: "atlas-pr-7", sha: "0123456789abcdef" });
  assert.ok(body.startsWith(MARKER));
  assert.match(body, /\[download atlas-pr-7\]\(https:\/\/x\/artifacts\/1\)/);
  assert.match(body, /`0123456`/);
  assert.match(body, /1 new file in Other/);
  assert.match(body, /- `src\/new\/b.ts`/);
  assert.match(body, /- `legacy`/);
});

test("comment without drift has no drift sections", () => {
  const body = comment({ drift: { other: [], emptyGroups: [] }, artifactUrl: "u", sha: "abcdef1" });
  assert.doesNotMatch(body, /Other|no longer/);
});

test("comment caps long drift lists", () => {
  const other = Array.from({ length: 25 }, (_, i) => `f${i}.ts`);
  const body = comment({ drift: { other, emptyGroups: [] }, artifactUrl: "u", sha: "abcdef1" });
  assert.match(body, /… and 5 more/);
});

test("failed comment links the run", () => {
  const body = comment({ failed: "https://run/1" });
  assert.ok(body.startsWith(MARKER));
  assert.match(body, /could not be built.*https:\/\/run\/1/s);
});

const root = { id: "world", children: [] };

test("checkModel accepts a model without repo", () => {
  assert.deepEqual(checkModel({ root }), []);
});

test("checkModel accepts repo \"..\"", () => {
  assert.deepEqual(checkModel({ repo: "..", root }), []);
});

test("checkModel rejects a repo under the home folder", () => {
  assert.deepEqual(checkModel({ repo: "~", root }), ['model.repo must be absent or ".." (got "~")']);
});

test("checkModel rejects a repo outside the checkout", () => {
  assert.deepEqual(checkModel({ repo: "../..", root }), ['model.repo must be absent or ".." (got "../..")']);
});

test("checkModel rejects a model without root.id", () => {
  assert.deepEqual(checkModel({ root: { children: [] } }), ["model.root.id is missing"]);
});
