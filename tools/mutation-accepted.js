// The mutants a person accepted as not testable, see dev-docs/testing/mutation.md.
const FIELDS = ['file', 'mutator', 'original', 'mutated', 'reason']

const isText = (value) => typeof value === 'string'
const oneLine = (text) => text.trim().replace(/\s+/g, ' ')

// The parser of Stryker ends a line at these characters, git does not: the line numbers of the two would differ.
const OTHER_LINE_BREAK = /\r(?!\n)|\u2028|\u2029/

// `original` is the text of the whole lines the mutant is on, `mutated` the same lines with the mutant.
function withText(report, mutant) {
  const { start, end } = mutant.location
  const { source } = report.files[mutant.file]
  if (OTHER_LINE_BREAK.test(source)) {
    throw new Error(`${mutant.file} contains a line break other than LF or CRLF, remove or escape it`)
  }
  const lines = source.split('\n').slice(start.line - 1, end.line)
  const text = lines.join('\n')
  const rest = lines.at(-1).slice(end.column - 1)
  const mutated = `${text.slice(0, start.column - 1)}${mutant.replacement}${rest}`
  return { ...mutant, original: oneLine(text), mutated: oneLine(mutated) }
}

/** Throws for a list with an incomplete entry, so a typo cannot accept more than intended. */
function parseAccepted(json) {
  const entries = JSON.parse(json)
  for (const entry of entries) {
    const missing = FIELDS.filter((field) => !isText(entry[field]) || (field !== 'mutated' && !entry[field].trim()))
    if (missing.length > 0) {
      throw new Error(`tools/mutation-accepted.json: ${missing.join(', ')} missing in ${JSON.stringify(entry)}`)
    }
  }
  return entries
}

const entryKey = ({ file, mutator, original, mutated }) =>
  JSON.stringify([file, mutator, oneLine(original), oneLine(mutated)])
const mutantKey = ({ file, mutatorName, original, mutated }) =>
  entryKey({ file, mutator: mutatorName, original, mutated })

/**
 * Takes the accepted mutants out of the undetected ones. Equal mutants, for example on a copied line, need an entry
 * each. With fewer entries all of them stay open, because it is unknown which one was accepted.
 */
function applyAccepted(undetected, entries) {
  const found = (key) => undetected.filter((mutant) => mutantKey(mutant) === key).length
  const allowed = (key, list) => list.filter((entry) => entryKey(entry) === key).length
  const isAccepted = (mutant) => allowed(mutantKey(mutant), entries) >= found(mutantKey(mutant))
  return {
    accepted: undetected.filter(isAccepted),
    open: undetected.filter((mutant) => !isAccepted(mutant)),
    unused: entries.filter(
      (entry, index) => allowed(entryKey(entry), entries.slice(0, index + 1)) > found(entryKey(entry))
    ),
  }
}

module.exports = { applyAccepted, oneLine, parseAccepted, withText }
