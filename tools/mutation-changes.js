// Reads the committed changes since a base ref from git: the files, and which lines of a file changed.
const { execFileSync } = require('node:child_process')

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 })

/**
 * Parses `git diff --name-status -z -M`. `before` is missing for an added file, `after` for a deleted one; they differ
 * for a renamed one.
 */
function parseChanges(output) {
  const fields = output.split('\0').filter(Boolean)
  const changes = []
  while (fields.length > 0) {
    const kind = fields.shift()[0]
    const before = kind === 'A' ? undefined : fields[0]
    const after = kind === 'D' ? undefined : fields[kind === 'R' ? 1 : 0]
    fields.splice(0, kind === 'R' ? 2 : 1)
    changes.push({ before, after })
  }
  return changes
}

function parseHunk([, , removed = '1', start, added = '1']) {
  const length = Number(added)
  // Without added lines, the hunk header names the line before the gap.
  return { first: Number(start), last: Number(start) + Math.max(length - 1, 0), length, removed: Number(removed) }
}

// A removal touches what spans the gap: it starts before the gap and ends after it.
const isTouched = ({ first, last, length }, start, end) =>
  length > 0 ? first <= end && last >= start : start <= first && end > first

/** Parses `git diff -U0` of one file: which ranges changed, and where the other lines were before. */
function parseLines(diff) {
  const hunks = [...diff.matchAll(/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/gm)].map(parseHunk)
  return {
    touches: (start, end) => hunks.some((hunk) => isTouched(hunk, start, end)),
    before: (line) =>
      hunks.filter(({ last }) => last < line).reduce((moved, { removed, length }) => moved + removed - length, line),
  }
}

const mergeBase = (base) => git('merge-base', base, 'HEAD').trim()

const readChanges = (from) => parseChanges(git('diff', '--name-status', '-z', '-M', '--no-ext-diff', from, 'HEAD'))

/** An added file has only new lines. */
function readLines(from, { before, file }) {
  const paths = [...new Set([before, file].filter(Boolean))]
  return parseLines(git('diff', '-U0', '-M', '--no-color', '--no-ext-diff', '--text', from, 'HEAD', '--', ...paths))
}

module.exports = { git, mergeBase, parseChanges, parseLines, readChanges, readLines }
