const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const { mkdtempSync, renameSync, rmSync, writeFileSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { test } = require('node:test')
const { mergeBase, parseChanges, parseLines, readChanges, readLines } = require('./mutation-changes.js')

test('given added, modified, deleted and renamed files, when parsing, then each has its paths', () => {
  const output = ['A', 'new.ts', 'M', 'same.ts', 'D', 'gone.ts', 'R087', 'old.ts', 'moved.ts', ''].join('\0')

  assert.deepEqual(parseChanges(output), [
    { before: undefined, after: 'new.ts' },
    { before: 'same.ts', after: 'same.ts' },
    { before: 'gone.ts', after: undefined },
    { before: 'old.ts', after: 'moved.ts' },
  ])
})

test('given no change, when parsing, then there are no files', () => {
  assert.deepEqual(parseChanges(''), [])
})

test('given replaced lines, when asking for a range, then only ranges with a new line are touched', () => {
  const lines = parseLines('@@ -10,2 +10,3 @@ context\n-a\n-b\n+a\n+b\n+c\n')

  assert.equal(lines.touches(9, 9), false)
  assert.equal(lines.touches(5, 10), true)
  assert.equal(lines.touches(12, 20), true)
  assert.equal(lines.touches(13, 13), false)
})

test('given removed lines only, when asking for a range, then it is touched if it spans the gap', () => {
  // The gap is between the lines 4 and 5.
  const lines = parseLines('@@ -5,2 +4,0 @@\n-a\n-b\n')

  assert.equal(lines.touches(4, 5), true)
  assert.equal(lines.touches(1, 100), true)
  assert.equal(lines.touches(1, 4), false)
  assert.equal(lines.touches(5, 6), false)
})

test('given lines removed at the start of the file, when asking for all lines, then none is touched', () => {
  assert.equal(parseLines('@@ -1,2 +0,0 @@\n-a\n-b\n').touches(1, 100), false)
})

test('given changes above a line, when asking where it was, then all of them are counted', () => {
  const lines = parseLines('@@ -2 +2,3 @@\n-a\n+a\n+b\n+c\n@@ -10,2 +11,0 @@\n-x\n-y\n')

  assert.equal(lines.before(1), 1)
  assert.equal(lines.before(5), 3)
  assert.equal(lines.before(11), 9)
  assert.equal(lines.before(12), 12)
})

// A repository in the current directory, without the GIT_* variables of a surrounding git hook.
function repository(context) {
  const [directory, former, environment] = [
    mkdtempSync(join(tmpdir(), 'mutation-changes-')),
    process.cwd(),
    process.env,
  ]
  process.env = Object.fromEntries(Object.entries(environment).filter(([name]) => !name.startsWith('GIT_')))
  process.chdir(directory)
  context.after(() => {
    process.chdir(former)
    process.env = environment
    rmSync(directory, { recursive: true })
  })
  const git = (...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args])
  git('init', '-q', '-b', 'main')
  return (message) => {
    git('add', '-A')
    git('commit', '-q', '--no-gpg-sign', '-m', message)
    return git
  }
}

test('given a renamed and edited file, when reading it, then lines are compared with the merge base', (context) => {
  const commit = repository(context)
  const lines = ['one', 'two', 'three', 'four', 'five', 'six']
  writeFileSync('old.ts', lines.join('\n'))
  const git = commit('base')
  const base = String(git('rev-parse', 'HEAD')).trim()
  git('checkout', '-q', '-b', 'topic')
  renameSync('old.ts', 'new.ts')
  writeFileSync('new.ts', ['one', 'added', ...lines.slice(1)].join('\n'))
  commit('topic')
  git('checkout', '-q', 'main')
  writeFileSync('other.ts', 'later')
  commit('main moves on')
  git('checkout', '-q', 'topic')

  assert.equal(mergeBase('main'), base)
  assert.deepEqual(readChanges(base), [{ before: 'old.ts', after: 'new.ts' }])
  const changed = readLines(base, { before: 'old.ts', file: 'new.ts' })
  assert.deepEqual([changed.touches(1, 1), changed.touches(2, 2), changed.touches(3, 7)], [false, true, false])
  assert.equal(changed.before(3), 2)
})
