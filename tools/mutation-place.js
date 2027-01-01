// Names a mutant and its place, so that it can be found in the report of another run.
const same = (line) => line

/** Equal for the same mutant in two reports. `lineOf` gives the line number in the other version of the file. */
const identity = (file, { location: { start, end }, mutatorName, replacement }, lineOf = same) =>
  JSON.stringify([file, lineOf(start.line), start.column, lineOf(end.line), end.column, mutatorName, replacement])

/** The place for `stryker run --mutate`, where columns start at 0. In a report they start at 1. */
const place = (file, { location: { start, end } }, lineOf = same) =>
  `${file}:${lineOf(start.line)}:${start.column - 1}-${lineOf(end.line)}:${end.column - 1}`

module.exports = { identity, place }
