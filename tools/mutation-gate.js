// Fails when a change leaves mutants undetected: on its own lines, or because it weakens a test. Compares HEAD with its
// merge base with a base ref: `node tools/mutation-gate.js origin/main`. See dev-docs/testing/mutation.md.
const { appendFileSync, existsSync, readFileSync } = require('node:fs')
const { parseAccepted } = require('./mutation-accepted.js')
const { mergeBase, readChanges, readLines } = require('./mutation-changes.js')
const { place } = require('./mutation-place.js')
const { mutationPlan, namesStryker } = require('./mutation-files.js')
const { mutateFiles, mutatePlaces, mutatePlacesAt } = require('./mutation-run.js')
const { judgeStatic } = require('./mutation-static.js')
const { mutationSummary } = require('./mutation-summary.js')
const { newlyUndetected, sortMutants, verdict } = require('./mutation-verdict.js')

const unique = (values) => [...new Set(values)]

// Static mutants cost a run of all tests each, so only those that can block are judged.
const canBlock =
  (sources) =>
  ({ file, location: { start, end } }) =>
    sources.get(file).testsChanged || sources.get(file).lines.touches(start.line, end.line)

const placesBefore = (mutants, sources) =>
  mutants.map((mutant) => {
    const { before, lines } = sources.get(mutant.file)
    return place(before, mutant, lines.before)
  })

/**
 * `mutateFiles` runs Stryker on files without static mutants. `mutatePlaces` and `mutateBase` run it on places, in HEAD
 * and in the merge base, static mutants included. All return its report. The merge base is only mutated where the tests
 * of a source changed and a mutant on an untouched line is undetected.
 */
function check({ plan, entries, linesOf, ...stryker }) {
  if (plan.sources.length === 0) {
    const { failed, text } = verdict(plan)
    return { failed, text: `${text}\nNo source to mutate.\n` }
  }
  const sources = new Map(plan.sources.map((source) => [source.file, { ...source, lines: linesOf(source) }]))
  const report = judgeStatic(stryker.mutateFiles([...sources.keys()]), canBlock(sources), stryker.mutatePlaces)
  const sorted = sortMutants(report, sources, entries)
  const places = unique(placesBefore(sorted.suspects, sources))
  const weakened = places.length > 0 ? newlyUndetected(sorted.suspects, stryker.mutateBase(places), sources) : []
  const { failed, text } = verdict({ ...plan, ...sorted, weakened })
  return { failed, text: `${text}\n${mutationSummary(report)}` }
}

function run(base) {
  const from = mergeBase(base)
  const changes = readChanges(from)
  const read = (file) => readFileSync(file, 'utf8')
  return check({
    plan: { ...mutationPlan(changes, existsSync), aware: namesStryker(changes, read) },
    entries: parseAccepted(read('tools/mutation-accepted.json')),
    linesOf: (source) => readLines(from, source),
    mutateFiles: (files) => mutateFiles('.', files),
    mutatePlaces: (places) => mutatePlaces('.', places),
    mutateBase: (places) => mutatePlacesAt(from, places),
  })
}

function runSafely(base) {
  try {
    return run(base)
  } catch (error) {
    return { failed: true, text: `## Mutation check: failed\n\nIt could not run: ${error.message}\n` }
  }
}

if (require.main === module) {
  const { failed, text } = runSafely(process.argv[2] ?? 'origin/main')
  process.stdout.write(text)
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, text)
  }
  process.exitCode = failed ? 1 : 0
}

module.exports = { check }
