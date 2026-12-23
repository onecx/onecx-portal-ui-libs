---
name: atlas-refresh
description: Use after adding, moving, or deleting source files, or when an Atlas preview comment on a pull request lists files "in Other". Places new files into meaningful groups in .atlas/model.json, verifies the Atlas build, and commits the model.
---

# Atlas refresh

`.atlas/model.json` is the meaning of the Atlas map: boxes, names, summaries, and which files each group owns.
`.claude/skills/atlas/build.mjs` adds the facts. Every container ends with a catch-all group whose id starts with
`other`, so no file is ever off the map. This skill moves the files your branch added out of Other.

## Steps

1. Build and check drift. Nothing here is committed.
   ```sh
   git fetch --quiet origin main
   BASE=$(git merge-base HEAD origin/main); [ -n "$BASE" ] || echo "STOP: no merge base with origin/main"
   OUT=$(mktemp -d)
   node .claude/skills/atlas/build.mjs .atlas/model.json --summary --no-history --no-source --out "$OUT/atlas.html"
   { git -c core.quotePath=false diff --name-status -M "$BASE"; git -c core.quotePath=false ls-files --others --exclude-standard | awk '{print "A\t" $0}'; } > "$OUT/changed.txt"
   node .github/scripts/atlas-preview.mjs drift "$OUT" --model .atlas/model.json --changed "$OUT/changed.txt"
   rm -r "$OUT"
   ```
   If the second line prints `STOP`, stop. `{"other":[],"emptyGroups":[]}` means there is nothing to do: stop.
2. For each path in `other`, read the file's opening lines and imports, then edit `.atlas/model.json`:
   - Add the path to the group that holds its neighbours or does the same job. The build gives each file to the
     first group in tree order whose `paths` match. So pick a group that comes before, in tree order, the Other
     group now holding the file: normally a sibling in the same container. A group after it never wins.
   - Use a glob only if it captures no file of another group; otherwise list the file path. A glob in an earlier
     group takes files away from later groups, so it must not match any file that belongs to a later group.
   - If no group fits and three or more new files share a purpose, add a group just before the container's Other
     group: a unique kebab-case `id` that does not start with `other`, a `name` of 1–3 words, a `summary` of 10
     words or fewer saying what it does.
   - A file that fits nowhere stays in Other. Report it as "no fitting group".
   - Never rename, remove, or reorder existing ids, except a group whose files were all deleted (step 3). Never
     edit an Other group's `paths`.
   - If the build listed the file under "no summary", add a `notes` entry of 10 words or fewer.
3. For each id in `emptyGroups`: if its files moved, point its `paths` at the new location; if they were deleted,
   remove the group, its id from `open` if listed, and every `links` entry that names it.
4. Repeat step 1 until `other` holds only files reported as "no fitting group", `emptyGroups` is empty, and the
   build says `0 unplaced`. A file you placed that is still in Other sits in a group after that Other group:
   move it to an earlier one.
5. Commit the model on its own:
   ```sh
   git diff --quiet HEAD -- .atlas/model.json || git commit -m "chore(atlas): place new files" -- .atlas/model.json
   ```
   This skips the commit when the model is unchanged and leaves other staged changes out of it.
   When you are making your own change locally, you may include `.atlas/model.json` in that commit instead.

Reply in three lines or fewer: files placed (with their group), groups added, files left in Other.
