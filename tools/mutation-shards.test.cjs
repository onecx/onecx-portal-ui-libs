const assert = require('node:assert/strict')
const { spawnSync } = require('node:child_process')
const { globSync, statSync } = require('node:fs')
const { join } = require('node:path')
const { test } = require('node:test')
const { shards, libSources, matrix } = require('./mutation-shards.js')
const { isSource } = require('./mutation-sources.js')

const ROOT = join(__dirname, '..')
const source = (file, size) => ({ file, size })
const cli = (...args) => spawnSync(process.execPath, [join(__dirname, 'mutation-shards.js'), ...args], { cwd: ROOT })

test('given sources below the shard size, when split, then there is one shard with all files', () => {
  assert.deepEqual(shards([source('b.ts', 10), source('a.ts', 20)], 100), [['a.ts', 'b.ts']])
})

test('given sources above the shard size, when split, then the shards are balanced by size', () => {
  const sources = [source('a.ts', 60), source('b.ts', 50), source('c.ts', 40), source('d.ts', 30), source('e.ts', 20)]

  assert.deepEqual(shards(sources, 100), [
    ['a.ts', 'd.ts', 'e.ts'],
    ['b.ts', 'c.ts'],
  ])
})

test('given one file above the shard size, when split, then it is alone in its shard', () => {
  const sources = [source('big.ts', 250), source('a.ts', 40), source('b.ts', 40), source('c.ts', 30)]

  assert.deepEqual(shards(sources, 100), [['big.ts'], ['a.ts'], ['b.ts'], ['c.ts']])
})

test('given the same sources in another order, when split, then the shards are the same', () => {
  const sources = [source('a.ts', 50), source('b.ts', 50), source('c.ts', 50), source('d.ts', 10)]

  assert.deepEqual(shards([...sources].reverse(), 100), shards(sources, 100))
})

test('given no sources, when split, then there is no shard', () => {
  assert.deepEqual(shards([], 100), [])
})

test('given the libs of this repository, when split, then each source of a lib is in exactly one of its shards', () => {
  process.chdir(ROOT)
  const libs = [...new Set(matrix().map(({ lib }) => lib))]
  assert.ok(libs.includes('angular-accelerator'))

  for (const lib of libs) {
    const expected = globSync(`libs/${lib}/**/*`).filter((file) => isSource(file) && statSync(file).isFile())
    const split = shards(libSources(lib))

    assert.deepEqual(split.flat().sort(), expected.sort())
    assert.equal(split.length, matrix().filter((entry) => entry.lib === lib).length)
    assert.ok(split.every((files) => files.length > 0))
  }
})

test('given no arguments, when run, then the matrix is printed with shard numbers from 1', () => {
  const printed = JSON.parse(cli().stdout)

  assert.deepEqual(printed, matrix())
  assert.deepEqual(
    printed.filter(({ lib }) => lib === 'angular-auth'),
    [{ lib: 'angular-auth', shard: 1 }]
  )
})

test('given a lib and a shard, when run, then the files of the shard are printed comma separated', () => {
  const { stdout, status } = cli('angular-accelerator', '2')

  assert.equal(status, 0)
  assert.deepEqual(String(stdout).split(','), shards(libSources('angular-accelerator'))[1])
})

for (const shard of ['0', '999', 'x']) {
  test(`given the unknown shard ${shard}, when run, then it fails without output`, () => {
    const { stdout, stderr, status } = cli('angular-auth', shard)

    assert.equal(status, 1)
    assert.equal(String(stdout), '')
    assert.match(String(stderr), /lib angular-auth has no shard/)
  })
}
