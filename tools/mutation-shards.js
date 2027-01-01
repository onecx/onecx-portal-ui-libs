// Splits the sources of each lib into shards for the nightly mutation run, so that every job fits into its timeout.
// Without arguments it prints the job matrix, with a lib and a shard number it prints the files of that shard, and
// with `run` as third argument it runs Stryker on them.
const { globSync, statSync } = require('node:fs')
const { runStryker } = require('./mutation-check-files.js')
const { isSource } = require('./mutation-sources.js')

// Source bytes per shard. Measured in angular-accelerator, the slowest lib: 63 bytes per mutant, 9 to 14 seconds per
// mutant on 4 cores. Assumed here: 50 bytes and 14 seconds, so a shard takes up to 2 hours and a file of 45 kB alone
// up to 3.5 hours. The workflow stops Stryker after 330 minutes.
const SHARD_BYTES = 25000
// Static mutants need a run of all specs each, which does not fit into the job timeout. The dry run of the largest lib
// takes longer than the default of 5 minutes.
const STRYKER_OPTIONS = ['--ignoreStatic', '--dryRunTimeoutMinutes', '30']

/** The sources Stryker mutates in a lib, as `{ file, size }`: the files the `mutate` patterns of the config select. */
const libSources = (lib) =>
  globSync(`libs/${lib}/**/*`)
    .map((file) => file.replaceAll('\\', '/'))
    .filter((file) => isSource(file) && statSync(file).isFile())
    .map((file) => ({ file, size: statSync(file).size }))

/** The files of each shard. Each file is in exactly one shard: the largest first, into the smallest shard so far. */
function shards(sources, shardBytes = SHARD_BYTES) {
  const total = sources.reduce((sum, { size }) => sum + size, 0)
  const result = Array.from({ length: Math.ceil(total / shardBytes) }, () => ({ size: 0, files: [] }))
  const bySize = [...sources].sort((a, b) => b.size - a.size || a.file.localeCompare(b.file, 'en'))
  for (const { file, size } of bySize) {
    const smallest = result.reduce((least, shard) => (shard.size < least.size ? shard : least))
    smallest.size += size
    smallest.files.push(file)
  }
  return result.map(({ files }) => files.sort())
}

/** The matrix of the nightly workflow: one entry per shard of each lib that has Vitest specs. */
const matrix = () =>
  globSync('libs/*/vitest.config.mts')
    .map((config) => config.replaceAll('\\', '/').split('/')[1])
    .sort()
    .flatMap((lib) => shards(libSources(lib)).map((_, index) => ({ lib, shard: index + 1 })))

/** Runs Stryker on the files, again with all specs of the lib if it fails. Returns whether it wrote a report. */
const runShard = (lib, files, run = runStryker) => run(lib, files, { options: STRYKER_OPTIONS }) !== undefined

if (require.main === module) {
  const [lib, shard, command] = process.argv.slice(2)
  const files = lib === undefined ? undefined : shards(libSources(lib))[Number(shard) - 1]
  if (lib === undefined) {
    process.stdout.write(JSON.stringify(matrix()))
  } else if (!files) {
    console.error(`lib ${lib} has no shard ${shard}`)
    process.exitCode = 1
  } else if (command === 'run') {
    process.exitCode = runShard(lib, files) ? 0 : 1
  } else {
    process.stdout.write(files.join(','))
  }
}

module.exports = { shards, libSources, matrix, runShard }
