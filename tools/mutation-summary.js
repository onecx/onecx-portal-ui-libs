// Prints a Markdown summary of a Stryker JSON report: the score and the mutants no test noticed.
const { readFileSync } = require('node:fs')
const { oneLine } = require('./mutation-accepted.js')

const DETECTED = ['Killed', 'Timeout']

const describe = ({ file, location, mutatorName, status, statusReason = '' }) =>
  `- ${status}: ${file}:${location.start.line} ${mutatorName}${statusReason && ` (${oneLine(statusReason).slice(0, 200)})`}`

const allMutants = (report) =>
  Object.entries(report.files).flatMap(([file, { mutants }]) => mutants.map((mutant) => ({ ...mutant, file })))

// Besides `Survived` and `NoCoverage`, a mutant with an error, such as `RuntimeError`, proves nothing about the tests.
// An `Ignored` mutant is undetected too, as in tools/mutation-check-files.js.
const isUndetected = ({ status }) => !DETECTED.includes(status)

function mutationSummary(report) {
  const mutants = allMutants(report)
  const detected = mutants.filter(({ status }) => DETECTED.includes(status)).length
  const undetected = mutants.filter(isUndetected)
  const valid = detected + undetected.length
  if (valid === 0) {
    return `${['## Mutation testing', '', 'No mutants to test.'].join('\n')}\n`
  }
  const score = `Score: **${((100 * detected) / valid).toFixed(1)} %** (${detected} of ${valid} mutants detected)`
  return `${['## Mutation testing', '', score, '', ...undetected.map(describe)].join('\n')}\n`
}

if (require.main === module) {
  process.stdout.write(mutationSummary(JSON.parse(readFileSync(process.argv[2], 'utf8'))))
}

module.exports = { mutationSummary, allMutants, describe, isUndetected }
