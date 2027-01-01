// Leaves out the mutants that can only change what is logged, see dev-docs/testing/mutation.md. Decided from the
// syntax tree of the source alone: a comment, a string or the status Stryker reports cannot leave a mutant out.
const ts = require('typescript')

const { SyntaxKind } = ts
const ASSIGNMENT = [SyntaxKind.FirstAssignment, SyntaxKind.LastAssignment]
const EFFECTS = [SyntaxKind.CallExpression, SyntaxKind.NewExpression, SyntaxKind.TaggedTemplateExpression].concat(
  [SyntaxKind.DeleteExpression, SyntaxKind.AwaitExpression, SyntaxKind.YieldExpression],
  [SyntaxKind.ArrowFunction, SyntaxKind.FunctionExpression, SyntaxKind.ClassExpression]
)
const STEPS = [SyntaxKind.PlusPlusToken, SyntaxKind.MinusMinusToken]
const LOGGER_METHODS = ['debug', 'info', 'warn', 'error']
const LOGGER_TYPE = /^(ReturnType<typeof createLogger>|ComponentLogger)$/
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
const isLoggerType = (type) => Boolean(type) && LOGGER_TYPE.test(type.getText())
// The `x` of `x.current`.
const refOf = (node) =>
  ts.isPropertyAccessExpression(node) && node.name.text === 'current' && ts.isIdentifier(node.expression)
    ? node.expression.text
    : undefined
// The `y` of `useRef(y)`.
const refValue = (node) =>
  node && ts.isCallExpression(node) && node.expression.getText() === 'useRef' && node.arguments.length === 1
    ? nameOf(node.arguments[0])
    : undefined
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
 * value of a logger of `createLogger`. Another use of the name makes it no logger.
 */
function loggerNames(values) {
  const isLogger = (name, seen = []) =>
    !seen.includes(name) &&
    values.has(name) &&
    values.get(name).every((value) => value === true || value === name || isLogger(value, [...seen, name])) &&
    values.get(name).some((value) => value !== name)
  return [...values.keys()].filter((name) => isLogger(name))
}

// The properties with the type of a logger, of each type alias and interface of the file.
function loggerMembers(sourceFile) {
  const types = new Map()
  for (const statement of sourceFile.statements) {
    let members
    if (ts.isInterfaceDeclaration(statement)) members = statement.members
    if (ts.isTypeAliasDeclaration(statement) && ts.isTypeLiteralNode(statement.type)) members = statement.type.members
    const loggers = members?.filter((member) => ts.isPropertySignature(member) && isLoggerType(member.type))
    if (loggers)
      types.set(
        statement.name.text,
        loggers.map((member) => member.name.getText())
      )
  }
  return types
}

/**
 * What the file says about its names. `values` per name: `true` for a logger, the name it is a copy of, or `false` for
 * anything else. `types` per name: the type of each declaration and assignment. `refs`: the names declared as
 * `useRef(y)`, with `y`. `written`: the names whose `current` the file assigns to.
 */
function namesOf(sourceFile) {
  const values = new Map()
  const types = new Map()
  const imports = []
  const refs = new Map()
  const written = new Set()
  const add = (map, name, value) => map.set(name, [...(map.get(name) ?? []), value])
  const visit = (node) => {
    const isImport = ts.isImportSpecifier(node) && ['createLogger', 'ComponentLogger'].includes(node.name.text)
    if (isImport) imports.push(node.name.text)
    const found = isImport ? undefined : binding(node)
    found?.names?.forEach((name) => {
      add(values, name, false)
      add(types, name, undefined)
    })
    if (found?.name) {
      const isLogger = isCreateLogger(found.value) || (!found.value && isLoggerType(found.type))
      add(values, found.name, isLogger || ((found.value && nameOf(found.value)) ?? false))
      add(types, found.name, found.type?.getText())
      if (refValue(found.value)) refs.set(found.name, refValue(found.value))
    }
    if (isAssignment(node)) written.add(refOf(node.left))
    ts.forEachChild(node, visit)
  }
  visit(sourceFile)
  return { values, types, imports, refs, written }
}

/**
 * Returns whether an expression is a logger. Without an import of `createLogger` or `ComponentLogger`, or with a second
 * meaning of `createLogger`, the file has no logger.
 */
function loggerTest(sourceFile, { values, types, imports, refs, written }) {
  if (imports.length === 0 || values.has('createLogger')) return () => false
  const names = loggerNames(values)
  const members = loggerMembers(sourceFile)
  // `x.logger`, where each declaration of `x` has a type of the file with a property `logger` of a logger.
  const isMember = (node) =>
    ts.isPropertyAccessExpression(node) &&
    ts.isIdentifier(node.expression) &&
    types.get(node.expression.text)?.every((type) => members.get(type)?.includes(node.name.text)) === true
  // `x.current` of the only declaration `x = useRef(y)`, where `y` is a logger and `x.current` is never assigned.
  const isRef = (node) => {
    const ref = refOf(node)
    return values.get(ref)?.length === 1 && names.includes(refs.get(ref)) && !written.has(ref)
  }
  return (node) => names.includes(nameOf(node)) || isCreateLogger(node) || isMember(node) || isRef(node)
}

// Returns whether a node is a log call: `debug`, `info`, `warn` or `error` on a logger, with optional chaining too.
function logCallTest(sourceFile) {
  const isLogger = loggerTest(sourceFile, namesOf(sourceFile))
  return (node) =>
    ts.isCallExpression(node) &&
    ts.isPropertyAccessExpression(node.expression) &&
    LOGGER_METHODS.includes(node.expression.name.text) &&
    isLogger(node.expression.expression)
}

// A statement that does nothing but log: a log call, an `if` around such statements, or a block of them.
function silentTest(isSilentCall) {
  const isSilent = (node) => {
    if (ts.isExpressionStatement(node)) return isSilentCall(node.expression)
    if (ts.isBlock(node)) return node.statements.length > 0 && node.statements.every(isSilent)
    return isSilentIf(node)
  }
  const isSilentIf = (node) =>
    ts.isIfStatement(node) &&
    !hasEffect(node.expression) &&
    isSilent(node.thenStatement) &&
    (!node.elseStatement || isSilent(node.elseStatement))
  return { isSilent, isSilentIf }
}

// An arrow function that does nothing but log. Stryker replaces it with `() => undefined`.
const isSilentArrow = (node, isSilentCall, isSilent) =>
  ts.isArrowFunction(node) &&
  !node.modifiers &&
  node.parameters.every((parameter) => ts.isIdentifier(parameter.name) && !parameter.initializer) &&
  (ts.isBlock(node.body) ? isSilent(node.body) : isSilentCall(node.body))

/**
 * The places of a file: a mutant `inside` one of them, or one that replaces a `whole` one, can only change what is
 * logged.
 */
function silentPlaces(sourceFile) {
  const isLogCall = logCallTest(sourceFile)
  const isSilentCall = (node) => isLogCall(node) && !node.arguments.some(hasEffect)
  const { isSilent, isSilentIf } = silentTest(isSilentCall)
  const range = (node) => ({ start: node.getStart(sourceFile), end: node.end })
  const inside = []
  const whole = []
  const visit = (node) => {
    if (isLogCall(node)) inside.push(...node.arguments.filter((argument) => !hasEffect(argument)).map(range))
    if (isSilentIf(node)) inside.push(range(node.expression))
    if ((ts.isBlock(node) && isSilent(node)) || isSilentArrow(node, isSilentCall, isSilent)) whole.push(range(node))
    ts.forEachChild(node, visit)
  }
  visit(sourceFile)
  return { inside, whole }
}

// The variables an expression reads, `this.x` as one of them.
function namesIn(expression) {
  const names = []
  const visit = (node) => {
    if (ts.isPropertyAccessExpression(node)) {
      if (node.expression.kind === SyntaxKind.ThisKeyword) names.push(`this.${node.name.text}`)
      else visit(node.expression)
    } else if (ts.isIdentifier(node)) {
      names.push(node.text)
    } else {
      ts.forEachChild(node, visit)
    }
  }
  visit(expression)
  return names
}

// Whether code reads a property or an element of something, other than of `this`, with one of the names.
function dereferences(node, names) {
  const isAccess = ts.isPropertyAccessExpression(node) || ts.isElementAccessExpression(node)
  if (
    isAccess &&
    node.expression.kind !== SyntaxKind.ThisKeyword &&
    namesIn(node).some((name) => names.includes(name))
  ) {
    return true
  }
  return ts.forEachChild(node, (child) => dereferences(child, names)) === true
}

const GUARDS = [SyntaxKind.AmpersandAmpersandToken, SyntaxKind.BarBarToken, SyntaxKind.QuestionQuestionToken]

// What decides in `node` whether other code runs: the `test`, that code, and what a mutant of the operator replaces.
function guardOf(node) {
  if (ts.isIfStatement(node)) {
    return { test: node.expression, guarded: [node.thenStatement, node.elseStatement].filter(Boolean) }
  }
  if (ts.isConditionalExpression(node)) {
    return { test: node.condition, guarded: [node.whenTrue, node.whenFalse], operation: node }
  }
  const isGuard = ts.isBinaryExpression(node) && GUARDS.includes(node.operatorToken.kind)
  return isGuard ? { test: node.left, guarded: [node.right], operation: node } : undefined
}

const WRAPPERS = [SyntaxKind.ParenthesizedExpression, SyntaxKind.NonNullExpression, SyntaxKind.AsExpression]

// Whether a property or an element of the value of `node` is read, as in `(a || b).c`.
function isReadFrom(node) {
  let value = node
  while (WRAPPERS.includes(value.parent.kind)) value = value.parent
  const { parent } = value
  const isAccess = ts.isPropertyAccessExpression(parent) || ts.isElementAccessExpression(parent)
  return isAccess && parent.expression === value
}

/**
 * The places where a mutant may make the code throw: an optional chain `?.`, a test that protects a read of a
 * property or element of a name it tests, and a ternary, `&&`, `||` or `??` whose value is read from.
 */
function crashPlaces(sourceFile) {
  const chains = []
  const tests = []
  const operations = []
  const range = (node) => ({ start: node.getStart(sourceFile), end: node.end })
  const visit = (node) => {
    if (node.questionDotToken) chains.push(range(node.questionDotToken))
    const guard = guardOf(node)
    if (guard && guard.guarded.some((code) => dereferences(code, namesIn(guard.test)))) {
      tests.push(range(guard.test))
      if (guard.operation) operations.push(range(guard.operation))
    }
    if (guard?.operation && isReadFrom(node)) tests.push(range(node))
    ts.forEachChild(node, visit)
  }
  visit(sourceFile)
  return { chains, tests, operations }
}

const isIn = (inner, outer) => outer.start <= inner.start && inner.end <= outer.end
const isSame = (one, other) => one.start === other.start && one.end === other.end

/** Returns whether a mutant at a location of a Stryker report (lines and columns from 1) can only change logs. */
function logPlaces(file, source) {
  const sourceFile = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true)
  const { inside, whole } = silentPlaces(sourceFile)
  const { chains, tests, operations } = crashPlaces(sourceFile)
  // Not for a mutant that removes a whole block or arrow function: code that only logs cannot throw when it is gone.
  const mayCrash = (mutant) =>
    chains.some((chain) => isIn(chain, mutant)) ||
    tests.some((test) => isIn(mutant, test)) ||
    operations.some((operation) => isSame(mutant, operation))
  const offset = ({ line, column }) => sourceFile.getPositionOfLineAndCharacter(line - 1, column - 1)
  return (location) => {
    try {
      const mutant = { start: offset(location.start), end: offset(location.end) }
      if (whole.some((place) => isSame(mutant, place))) return true
      return mutant.start < mutant.end && inside.some((place) => isIn(mutant, place)) && !mayCrash(mutant)
    } catch {
      return false
    }
  }
}

/**
 * The mutants of a Stryker report, each with its file: `judged`, and `leftOut` for those in logs. A file without
 * its source in the report has no mutant left out.
 */
function splitLogs(report) {
  const judged = []
  const leftOut = []
  for (const [file, { source, mutants }] of Object.entries(report.files)) {
    const isLog = typeof source === 'string' ? logPlaces(file, source) : () => false
    mutants.forEach((mutant) => (isLog(mutant.location) ? leftOut : judged).push({ ...mutant, file }))
  }
  return { judged, leftOut }
}

module.exports = { splitLogs }
