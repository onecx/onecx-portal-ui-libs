# Agent instructions

## Atlas map

`.atlas/model.json` describes this repository as nested boxes for the [Atlas](https://github.com/papapitufo/atlas)
map; `.github/workflows/atlas-preview.yml` builds a preview of it for every pull request. After adding, moving, or
deleting source files, run the `atlas-refresh` skill (`.claude/skills/atlas-refresh/SKILL.md`): it places new files
that landed in an "Other" group and verifies the build. Never rename or remove existing box ids, except a group
whose files were all deleted (atlas-refresh step 3). Generated files in `.atlas/` are not committed.
