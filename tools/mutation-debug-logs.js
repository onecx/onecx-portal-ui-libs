// Leaves out the mutants that can only change a debug log message, see dev-docs/testing/mutation.md. Decided from the
// syntax tree of the source alone: a comment, a string or the status Stryker reports cannot leave a mutant out.
const ts = require('typescript')

const { SyntaxKind } = ts
const ASSIGNMENT = [SyntaxKind.FirstAssignment, SyntaxKind.LastAssignment]
const EFFECTS = [SyntaxKind.CallExpression, SyntaxKind.NewExpression, SyntaxKind.TaggedTemplateExpression].concat(
  [SyntaxKind.DeleteExpression, SyntaxKind.AwaitExpression, SyntaxKind.YieldExpression],
  [SyntaxKind.ArrowFunction, SyntaxKind.FunctionExpression, SyntaxKind.ClassExpression]
)
const STEPS = [SyntaxKind.PlusPlusToken, SyntaxKind.MinusMinusToken]
// Other things that have a name. A name they have is no logger.
const NAMED = [SyntaxKind.FunctionDeclaration, SyntaxKind.MethodDeclaration].concat(
  [SyntaxKind.GetAccessor, SyntaxKind.SetAccessor, SyntaxKind.ClassDeclaration, SyntaxKind.ClassExpression],
  [SyntaxKind.EnumDeclaration, SyntaxKind.ModuleDeclaration, SyntaxKind.ImportEqualsDeclaration],
  [SyntaxKind.ImportSpecifier, SyntaxKind.ImportClause, SyntaxKind.NamespaceImport]
)

const isAssignment = (node) =>
  ts.isBinaryExpression(node) && node.operatorToken.kind >= ASSIGNMENT[0] && node.operatorToken.kind <= ASSIGNMENT[1]
const isStep = (node) =>
  (ts.isPrefixUnaryExpression(node) || ts.isPostfixUnaryExpression(node)) && STEPS.includes(node.operator)
// Code that can do more than compute a value, or that runs later. A mutant in it is judged as anywhere else.
const hasEffect = (node) =>
  EFFECTS.includes(node.kind) || isAssignment(node) || isStep(node) || ts.forEachChild(node, hasEffect) === true

// `createLogger(...)` with arguments without effect.
const isCreateLogger = (node) =>
  Boolean(node) &&
  ts.isCallExpression(node) &&
  ts.isIdentifier(node.expression) &&
  node.expression.text === 'createLogger' &&
  !node.arguments.some(hasEffect)
const isLoggerType = (type) =>
  Boolean(type) && /^(ReturnType<typeof createLogger>|ComponentLogger)$/.test(type.getText())
// The name of `name` and of `this.name`.
const nameOf = (node) => {
  if (ts.isIdentifier(node)) return node.text
  const isOwn = ts.isPropertyAccessExpression(node) && node.expression.kind === SyntaxKind.ThisKeyword
  return isOwn ? node.name.text : undefined
}

// How the file gives a value to a name: as a variable, parameter or property, or by assigning to it. `names` are
// given another meaning: by a pattern, or as a function, method, accessor, class, enum, namespace or import.
function binding(node) {
  const declares = ts.isVariableDeclaration(node) || ts.isParameter(node) || ts.isPropertyDeclaration(node)
  if (declares && (ts.isIdentifier(node.name) || ts.isPrivateIdentifier(node.name))) {
    return { name: node.name.text, type: node.type, value: node.initializer }
  }
  if (declares || ts.isBindingElement(node)) {
    return { names: node.name.getText().match(/[\w$]+/g) ?? [] }
  }
  if (NAMED.includes(node.kind)) return { names: [node.name?.text] }
  if (!isAssignment(node)) return undefined
  if (ts.isObjectLiteralExpression(node.left) || ts.isArrayLiteralExpression(node.left)) {
    return { names: node.left.getText().match(/[\w$]+/g) ?? [] }
  }
  const name = nameOf(node.left)
  return name && { name, value: node.right }
}

/**
 * The names that are loggers everywhere in the file: each of their declarations and assignments has the type or the
 * value of a logger of `createLogger`. Another use of the name makes it no logger. Without an import of `createLogger`,
 * or with a second meaning of that name, the file has no logger: `undefined`.
 */
function loggerNames(sourceFile) {
  // Per name: `true` for a logger, the name it is a copy of, or `false` for anything else.
  const values = new Map()
  let imported = false
  const add = (name, value) => values.set(name, [...(values.get(name) ?? []), value])
  const visit = (node) => {
    const isImport = ts.isImportSpecifier(node) && node.name.text === 'createLogger'
    imported ||= isImport
    const found = isImport ? undefined : binding(node)
    found?.names?.forEach((name) => add(name, false))
    if (found?.name) {
      const isLogger = isCreateLogger(found.value) || (!found.value && isLoggerType(found.type))
      add(found.name, isLogger || ((found.value && nameOf(found.value)) ?? false))
    }
    ts.forEachChild(node, visit)
  }
  visit(sourceFile)
  const isLogger = (name, seen = []) =>
    !seen.includes(name) &&
    values.has(name) &&
    values.get(name).every((value) => value === true || value === name || isLogger(value, [...seen, name])) &&
    values.get(name).some((value) => value !== name)
  return imported && !values.has('createLogger') ? [...values.keys()].filter((name) => isLogger(name)) : undefined
}

// `logger.debug(...)`, `this.logger.debug(...)` and `createLogger(...).debug(...)`, with optional chaining too.
const isDebugCall = (node, loggers) =>
  ts.isCallExpression(node) &&
  ts.isPropertyAccessExpression(node.expression) &&
  node.expression.name.text === 'debug' &&
  (loggers.includes(nameOf(node.expression.expression)) || isCreateLogger(node.expression.expression))

/**
 * Returns whether a mutant at a location of a Stryker report (lines and columns from 1) can only change debug logs:
 * it is inside an argument without effect of a debug call on a logger, or it replaces a block that contains nothing
 * but such calls with only such arguments.
 */
function debugLogPlaces(file, source) {
  const sourceFile = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true)
  const loggers = loggerNames(sourceFile)
  if (!loggers) return () => false
  const range = (node) => ({ start: node.getStart(sourceFile), end: node.end })
  const isSilentCall = (node) => isDebugCall(node, loggers) && !node.arguments.some(hasEffect)
  const isSilent = (statement) => ts.isExpressionStatement(statement) && isSilentCall(statement.expression)
  const inside = []
  const whole = []
  const visit = (node) => {
    if (isDebugCall(node, loggers)) {
      inside.push(...node.arguments.filter((argument) => !hasEffect(argument)).map(range))
    }
    if (ts.isBlock(node) && node.statements.length > 0 && node.statements.every(isSilent)) {
      whole.push(range(node))
    }
    ts.forEachChild(node, visit)
  }
  visit(sourceFile)
  const offset = ({ line, column }) => sourceFile.getPositionOfLineAndCharacter(line - 1, column - 1)
  return (location) => {
    try {
      const [start, end] = [offset(location.start), offset(location.end)]
      return (
        (start < end && inside.some((place) => place.start <= start && end <= place.end)) ||
        whole.some((place) => place.start === start && place.end === end)
      )
    } catch {
      return false
    }
  }
}

/**
 * The mutants of a Stryker report, each with its file: `judged`, and `leftOut` for those in debug logs. A file without
 * its source in the report has no mutant left out.
 */
function splitDebugLogs(report) {
  const judged = []
  const leftOut = []
  for (const [file, { source, mutants }] of Object.entries(report.files)) {
    const isDebugLog = typeof source === 'string' ? debugLogPlaces(file, source) : () => false
    mutants.forEach((mutant) => (isDebugLog(mutant.location) ? leftOut : judged).push({ ...mutant, file }))
  }
  return { judged, leftOut }
}

module.exports = { splitDebugLogs }
