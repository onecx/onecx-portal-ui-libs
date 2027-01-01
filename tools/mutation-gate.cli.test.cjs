const assert = require('node:assert/strict')
const { execFileSync, spawnSync } = require('node:child_process')
const { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { test } = require('node:test')

// A repository with one commit, without the GIT_* variables of a surrounding git hook.
function repository(context) {
  const directory = mkdtempSync(join(tmpdir(), 'mutation-gate-'))
  context.after(() => rmSync(directory, { recursive: true }))
  const own = Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_'))
  const env = { ...Object.fromEntries(own), GITHUB_STEP_SUMMARY: join(directory, 'summary.md') }
  const git = (...args) =>
    execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd: directory, env })
  git('init', '-q')
  mkdirSync(join(directory, 'tools'))
  writeFileSync(join(directory, 'tools/mutation-accepted.json'), '[]')
  git('add', '-A')
  git('commit', '-q', '--no-gpg-sign', '-m', 'base')
  const gate = (base) =>
    spawnSync(process.execPath, [join(__dirname, 'mutation-gate.js'), base], {
      cwd: directory,
      env,
      encoding: 'utf8',
    })
  return { gate, summary: () => readFileSync(env.GITHUB_STEP_SUMMARY, 'utf8') }
}

test('given no change, when the check runs, then it exits 0 and writes the summary', (context) => {
  const { gate, summary } = repository(context)

  const { status, stdout } = gate('HEAD')

  assert.equal(status, 0)
  assert.match(stdout, /## Mutation check: passed/)
  assert.equal(summary(), stdout)
})

test('given an unknown base, when the check runs, then it exits 1 and says that it could not run', (context) => {
  const { gate, summary } = repository(context)

  const { status, stdout } = gate('no-such-ref')

  assert.equal(status, 1)
  assert.match(stdout, /## Mutation check: failed\n\nIt could not run: /)
  assert.equal(summary(), stdout)
})
