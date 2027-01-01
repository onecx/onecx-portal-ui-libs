// Judges static mutants, which a run with `--ignoreStatic` leaves out: code that runs when a module is loaded, in
// `beforeAll` or in a `describe` body.
const { identity, place } = require('./mutation-place.js')
const { allMutants, isUndetected } = require('./mutation-summary.js')

// `--ignoreStatic` also lists the covering tests, of which there are none. A comment that hides a static mutant leaves
// the list out. `statusReason` proves nothing: a comment can contain any text.
const isStatic = (mutant) => mutant.status === 'Ignored' && mutant.static === true && mutant.coveredBy !== undefined

// If tests also run the code themselves, only those tests had to notice the mutant, but others may.
const needsAllTests = (mutant) =>
  isStatic(mutant) || (mutant.static === true && mutant.status !== 'Ignored' && isUndetected(mutant))

/**
 * Runs the static mutants for which `isRelevant` again, with all tests that load their file, and returns the report
 * with the new results. `mutatePlaces` runs Stryker without `--ignoreStatic` on a list of places.
 */
function judgeStatic(report, isRelevant, mutatePlaces) {
  const open = allMutants(report).filter((mutant) => needsAllTests(mutant) && isRelevant(mutant))
  if (open.length === 0) {
    return report
  }
  const places = [...new Set(open.map((mutant) => place(mutant.file, mutant)))]
  const judged = new Map(allMutants(mutatePlaces(places)).map((mutant) => [identity(mutant.file, mutant), mutant]))
  const missing = open.find((mutant) => !judged.has(identity(mutant.file, mutant)))
  if (missing) {
    throw new Error(`Stryker did not judge the static mutant at ${place(missing.file, missing)}`)
  }
  const isOpen = new Set(open.map((mutant) => identity(mutant.file, mutant)))
  const withResult = (file) => (mutant) => {
    const key = identity(file, mutant)
    return isOpen.has(key) ? judged.get(key) : mutant
  }
  const files = Object.entries(report.files).map(([file, content]) => [
    file,
    { ...content, mutants: content.mutants.map(withResult(file)) },
  ])
  return { ...report, files: Object.fromEntries(files) }
}

module.exports = { isStatic, judgeStatic }
