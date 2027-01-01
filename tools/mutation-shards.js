// Splits the sources of each lib into shards for the nightly mutation run, so that every job fits into its timeout.
// Without arguments it prints the job matrix, with a lib and a shard number it prints the files of that shard.
const { globSync, statSync } = require('node:fs')
const { isSource } = require('./mutation-sources.js')

// Source bytes per shard. Measured in angular-accelerator, the slowest lib: 63 bytes per mutant, 9 to 14 seconds per
// mutant on 4 cores. Assumed here: 50 bytes and 14 seconds, so a shard takes up to 2 hours and a file of 45 kB alone
// up to 3.5 hours. The job stops after 350 minutes.
const SHARD_BYTES = 25000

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

if (require.main === module) {
  const [lib, shard] = process.argv.slice(2)
  if (lib === undefined) {
    process.stdout.write(JSON.stringify(matrix()))
  } else {
    const files = shards(libSources(lib))[Number(shard) - 1]
    if (!files) {
      console.error(`lib ${lib} has no shard ${shard}`)
      process.exit(1)
    }
    process.stdout.write(files.join(','))
  }
}

module.exports = { shards, libSources, matrix }
