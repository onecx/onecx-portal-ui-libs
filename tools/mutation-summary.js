// Prints a Markdown summary of a Stryker JSON report: the score and the mutants no test noticed.
const { readFileSync } = require('node:fs')
const { oneLine } = require('./mutation-accepted.js')
const { splitDebugLogs } = require('./mutation-debug-logs.js')

const DETECTED = ['Killed', 'Timeout']

const describe = ({ file, location, mutatorName, status, statusReason = '' }) =>
  `- ${status}: ${file}:${location.start.line} ${mutatorName}${statusReason && ` (${oneLine(statusReason).slice(0, 200)})`}`

// Without the mutants in debug logs: no tool judges them.
const allMutants = (report) => splitDebugLogs(report).judged

// Besides `Survived` and `NoCoverage`, a mutant with an error, such as `RuntimeError`, proves nothing about the tests.
// An `Ignored` mutant is undetected too, as in tools/mutation-check-files.js, unless the run left it out as static.
const isUndetected = (mutant) => !DETECTED.includes(mutant.status) && !isStatic(mutant)
// `--ignoreStatic` also lists the covering tests, of which there are none. A comment that hides a static mutant leaves
// the list out. `statusReason` proves nothing: a comment can contain any text.
const isStatic = (mutant) => mutant.status === 'Ignored' && mutant.static === true && mutant.coveredBy !== undefined

function mutationSummary(report) {
  const mutants = allMutants(report)
  const detected = mutants.filter(({ status }) => DETECTED.includes(status)).length
  const undetected = mutants.filter(isUndetected)
  const valid = detected + undetected.length
  const ignored = mutants.filter(isStatic).length
  const notes =
    ignored > 0
      ? [`Static mutants ignored: ${ignored}. They are tested only where a pull request changes their line.`, '']
      : []
  if (valid === 0) {
    return `${['## Mutation testing', '', 'No mutants to test.', ...notes.slice(0, 1)].join('\n')}\n`
  }
  const score = `Score: **${((100 * detected) / valid).toFixed(1)} %** (${detected} of ${valid} mutants detected)`
  return `${['## Mutation testing', '', score, '', ...notes, ...undetected.map(describe)].join('\n')}\n`
}

/** The summary, and how many mutants in debug logs it leaves out. */
function summaryWithLeftOut(report) {
  const leftOut = splitDebugLogs(report).leftOut.length
  const summary = mutationSummary(report)
  return leftOut > 0 ? `${summary.trimEnd()}\n\nMutants in debug log calls left out: ${leftOut}.\n` : summary
}

if (require.main === module) {
  process.stdout.write(summaryWithLeftOut(JSON.parse(readFileSync(process.argv[2], 'utf8'))))
}

module.exports = { mutationSummary: summaryWithLeftOut, allMutants, describe, isStatic, isUndetected }
