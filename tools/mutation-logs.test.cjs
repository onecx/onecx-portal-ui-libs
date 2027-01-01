const assert = require('node:assert/strict')
const { test } = require('node:test')
const { parseLines } = require('./mutation-changes.js')
const { checkFiles } = require('./mutation-check-files.js')
const { splitLogs } = require('./mutation-logs.js')
const { check } = require('./mutation-gate.js')
const { mutationSummary } = require('./mutation-summary.js')

const FILE = 'libs/a/src/a.ts'
const IMPORT = "import { createLogger } from './utils/logger.utils'"
const CLASS = [IMPORT, 'class A {', "  private readonly logger = createLogger('A')", '  run(value: number) {']

// The location Stryker reports for the first occurrence of `text` after `from`: lines and columns start at 1.
function at(source, text, from = '') {
  const start = source.indexOf(text, source.indexOf(from))
  assert.notEqual(start, -1, `${text} is not in the source`)
  const position = (offset) => {
    const before = source.slice(0, offset).split('\n')
    return { line: before.length, column: before.at(-1).length + 1 }
  }
  return { start: position(start), end: position(start + text.length) }
}

const mutantAt = (location, extra = {}) => ({
  status: 'Survived',
  mutatorName: 'M',
  replacement: '',
  location,
  ...extra,
})
const reportOf = (source, ...mutants) => ({ files: { [FILE]: { source, mutants } } })
// Whether a mutant that replaces `text` is left out.
const isLeftOut = (source, text, from) =>
  splitLogs(reportOf(source, mutantAt(at(source, text, from)))).leftOut.length === 1
const inMethod = (...lines) => [...CLASS, ...lines, '  }', '}'].join('\n')

test('given a mutant in an argument of a log call on a logger, when split, then it is left out', () => {
  const source = inMethod("    this.logger.debug('message', { value }, value > 1 ? 'a' : 'b')")

  assert.equal(isLeftOut(source, "'message'"), true)
  assert.equal(isLeftOut(source, '{ value }'), true)
  assert.equal(isLeftOut(source, 'value > 1'), true)
})

test('given the ways the libs write a log call, when split, then the arguments of each are left out', () => {
  const variable = [IMPORT, "const logger = createLogger('a')", "export const f = () => logger?.debug('one')"]
  const direct = [IMPORT, "export const f = () => createLogger('a').debug('two')"]
  const parameter = [IMPORT, "function f(logger: ReturnType<typeof createLogger>) {\n  logger.debug('three')\n}"]
  const assigned = [...CLASS.slice(0, 2), '  private readonly logger: ReturnType<typeof createLogger>']
  const copied = inMethod('    const logger = this.logger', "    logger.debug('five')")

  assert.equal(isLeftOut(variable.join('\n'), "'one'"), true)
  assert.equal(isLeftOut(direct.join('\n'), "'two'"), true)
  assert.equal(isLeftOut(direct.join('\n'), "'a'"), false)
  assert.equal(isLeftOut(parameter.join('\n'), "'three'"), true)
  assert.equal(
    isLeftOut(
      [
        ...assigned,
        "  constructor() {\n    this.logger = createLogger('A')",
        "    this.logger?.debug('four')\n  }\n}",
      ].join('\n'),
      "'four'"
    ),
    true
  )
  assert.equal(isLeftOut(copied, "'five'"), true)
})

test('given a log call over several lines, when split, then a mutant in a later line is left out', () => {
  const source = inMethod(
    '    this.logger.debug(',
    "      'first',",
    "      { key: 'second' }",
    '    )',
    '    return value'
  )

  assert.equal(isLeftOut(source, "{ key: 'second' }"), true)
  assert.equal(isLeftOut(source, "'second'"), true)
  assert.equal(isLeftOut(source, 'return value'), false)
})

test('given a comment or a string that contains a log call, when split, then its line is judged', () => {
  const comment = inMethod("    const a = 'x' // this.logger.debug('x')", "    /* this.logger.debug( */ const b = 'y'")
  const string = inMethod('    const text = "this.logger.debug(\'z\')"', "    const more = `this.logger.debug(${'w'})`")

  assert.equal(isLeftOut(comment, "'x'"), false)
  assert.equal(isLeftOut(comment, "'y'"), false)
  assert.equal(isLeftOut(string, "'z'"), false)
  assert.equal(isLeftOut(string, "'w'"), false)
})

test('given a log call on something that is no logger, when split, then its arguments are judged', () => {
  const other = inMethod("    other.debug('a')", "    console.table('b')", "    this.tracer.warn('c')")
  const notImported = inMethod("    this.logger.debug('d')").replace(
    IMPORT,
    'const createLogger = (name) => ({ debug: run })'
  )
  const secondValue = inMethod('    this.logger = { debug: (text) => store(text) }', "    this.logger.debug('e')")
  const shadowed = inMethod('    const logger = { debug: store }', "    logger.debug('f')")
  const otherMethod = inMethod(
    "    this.logger.log('g')",
    "    this.logger.debugAll('h')",
    "    this.logger['debug']('i')"
  )

  assert.equal(isLeftOut(other, "'a'"), false)
  assert.equal(isLeftOut(other, "'b'"), false)
  assert.equal(isLeftOut(other, "'c'"), false)
  assert.equal(isLeftOut(notImported, "'d'"), false)
  assert.equal(isLeftOut(secondValue, "'e'"), false)
  assert.equal(isLeftOut(shadowed, "'f'"), false)
  assert.equal(isLeftOut(otherMethod, "'g'"), false)
  assert.equal(isLeftOut(otherMethod, "'h'"), false)
  assert.equal(isLeftOut(otherMethod, "'i'"), false)
})

test('given a logger name with another meaning in the file, when split, then its log calls are judged', () => {
  const call = "    this.logger.debug('a')"
  const others = ['  get logger() {\n    return store\n  }', '  set logger(value) {}', '  logger() {}']
    .map((member) => inMethod(call).replace('  run(', `${member}\n  run(`))
    .concat(['class logger {}', 'enum logger {}', 'namespace logger {}', "import { logger } from './b'"])
    .concat(["import logger from './b'", "import * as logger from './b'"])
    .map((line) => (line.includes(call) ? line : `${line}\n${inMethod(call)}`))
  const targets = ['({ logger: this.logger } = other)', '[this.logger] = others', '({ logger } = other)']

  others.forEach((source) => assert.equal(isLeftOut(source, "'a'"), false, source))
  targets.forEach((target) => assert.equal(isLeftOut(inMethod(`    ${target}`, call), "'a'"), false, target))
})

test('given createLogger with an argument that has an effect, when split, then it gives no logger', () => {
  const property = inMethod("    this.logger.debug('a')").replace("createLogger('A')", 'createLogger(register())')
  const direct = [IMPORT, "export const f = () => createLogger(count++).debug('b')"].join('\n')

  assert.equal(isLeftOut(property, "'a'"), false)
  assert.equal(isLeftOut(direct, "'b'"), false)
})

test('given a mutant on the line of a log call but not in its arguments, when split, then it is judged', () => {
  const source = inMethod("    if (value > 0) this.logger.debug('a'); else this.count = value + 1")

  assert.equal(isLeftOut(source, 'value > 0'), false)
  assert.equal(isLeftOut(source, 'value + 1'), false)
  assert.equal(isLeftOut(source, "this.logger.debug('a')"), false)
  assert.equal(isLeftOut(source, "'a'"), true)
})

test('given an argument with an effect, when split, then only the mutants in that argument are judged', () => {
  const effects = ['load(value)', 'new Thing(value)', '(this.count = 1)', 'this.count++', '--this.count']
    .concat(['delete this.cache[value]', 'await this.next', '() => value', 'tag`text`'])
    .map((argument, index) => `    this.logger.debug('message ${index}', { key: ${argument} })`)
  const source = inMethod(...effects).replace('run(value', 'async run(value')

  effects.forEach((line, index) => {
    assert.equal(isLeftOut(source, `'message ${index}'`), true, line)
    assert.equal(isLeftOut(source, 'key', `'message ${index}'`), false, line)
    assert.equal(isLeftOut(source, line.slice(line.indexOf('{ key')), `'message ${index}'`), false, line)
  })
})

test('given an if with nothing but log calls, when split, then its block and its condition are left out', () => {
  const source = inMethod(
    '    if (value > 1) {',
    "      this.logger.debug('a', value)",
    "      this.logger.debug('b')",
    '    }'
  )

  assert.equal(isLeftOut(source, "{\n      this.logger.debug('a', value)\n      this.logger.debug('b')\n    }"), true)
  assert.equal(isLeftOut(source, 'value > 1'), true)
})

test('given a block with more than silent log calls, when a mutant replaces it, then it is judged', () => {
  const mixed = inMethod("    if (value) {\n      this.logger.debug('a')\n      this.count = 1\n    }")
  const effect = inMethod("    if (value) {\n      this.logger.debug('a', load())\n    }")
  const returned = inMethod("    if (value) {\n      return this.logger.debug('a')\n    }")
  const empty = inMethod('    if (value) {\n    }')

  assert.equal(isLeftOut(mixed, "{\n      this.logger.debug('a')\n      this.count = 1\n    }"), false)
  assert.equal(isLeftOut(effect, "{\n      this.logger.debug('a', load())\n    }"), false)
  assert.equal(isLeftOut(returned, "{\n      return this.logger.debug('a')\n    }"), false)
  assert.equal(isLeftOut(empty, '{\n    }'), false)
})

test('given the status and reason Stryker reports, when split, then they decide nothing', () => {
  const source = inMethod("    this.logger.debug('a') // Stryker disable next-line all", "    return 'b'")
  const ignored = { status: 'Ignored', statusReason: 'inside logger.debug(' }

  const { judged, leftOut } = splitLogs(
    reportOf(source, mutantAt(at(source, "'a'"), { status: 'Killed' }), mutantAt(at(source, "'b'"), ignored))
  )

  assert.deepEqual(
    leftOut.map(({ status, file }) => [status, file]),
    [['Killed', FILE]]
  )
  assert.deepEqual(
    judged.map(({ status, file }) => [status, file]),
    [['Ignored', FILE]]
  )
})

test('given a report without the source or with a location outside it, when split, then all is judged', () => {
  const source = inMethod("    this.logger.debug('a')")
  const outside = { start: { line: 99, column: 1 }, end: { line: 99, column: 2 } }

  assert.equal(splitLogs({ files: { [FILE]: { mutants: [mutantAt(at(source, "'a'"))] } } }).judged.length, 1)
  assert.equal(splitLogs(reportOf(source, mutantAt(outside), mutantAt({ start: outside.start }))).judged.length, 2)
})

test('given each log method of a logger, when split, then its arguments are left out', () => {
  const methods = ['debug', 'info', 'warn', 'error']
  const source = inMethod(...methods.map((method) => `this.logger.${method}('logger ${method}')`))

  methods.forEach((method) => assert.equal(isLeftOut(source, `'logger ${method}'`), true, method))
})

test('given a console call, when split, then its arguments, arrow function and condition are judged', () => {
  const methods = ['log', 'debug', 'info', 'warn', 'error']
  const calls = methods.map((method) => `    console.${method}('console ${method}')`)
  const arrow = "(e) => console.error('a', e)"
  const source = inMethod(...calls, `    load().catch(${arrow})`, "    if (value > 1) console.warn('b')")

  methods.forEach((method) => assert.equal(isLeftOut(source, `'console ${method}'`), false, method))
  assert.equal(isLeftOut(source, arrow), false)
  assert.equal(isLeftOut(source, 'value > 1'), false)
})

test('given a logger of a type of the file, when split, then its log calls are left out', () => {
  const source = [
    "import type { ComponentLogger } from '@onecx/accelerator'",
    'type Host = { logger: ComponentLogger; store: Store }',
    'interface Other { logger: ComponentLogger }',
    "function f(host: Host) {\n  host.logger.info('a')\n  host.store.info('b')\n}",
    "function g(other: Other) {\n  other.logger.error('c')\n}",
  ].join('\n')
  const untyped = `${source}\nfunction h(host: any) {}`

  assert.equal(isLeftOut(source, "'a'"), true)
  assert.equal(isLeftOut(source, "'b'"), false)
  assert.equal(isLeftOut(source, "'c'"), true)
  assert.equal(isLeftOut(untyped, "'a'"), false)
})

test('given a ref of a logger, when split, then the log calls on its current value are left out', () => {
  const source = [
    IMPORT,
    "const fallback = createLogger('a')",
    'function f() {',
    '  const ref = useRef(fallback)',
    "  ref.current.error('b')",
    '}',
  ].join('\n')
  const written = `${source}\nfunction g() {\n  ref.current = store\n}`
  const second = `${source}\nfunction g(ref: Ref) {}`
  const noLogger = source.replace('useRef(fallback)', 'useRef(store)')

  assert.equal(isLeftOut(source, "'b'"), true)
  assert.equal(isLeftOut(written, "'b'"), false)
  assert.equal(isLeftOut(second, "'b'"), false)
  assert.equal(isLeftOut(noLogger, "'b'"), false)
})

test('given an arrow function that only logs, when a mutant replaces it, then it is left out', () => {
  const short = "(error) => this.logger.warn('a', error)"
  const block = "(e) => {\n      this.logger.error('b', e)\n    }"
  const source = inMethod(`    load().catch(${short})`, `    load().catch(${block})`)

  assert.equal(isLeftOut(source, short), true)
  assert.equal(isLeftOut(source, block), true)
})

test('given an arrow function that does more than log, when a mutant replaces it, then it is judged', () => {
  const arrows = [
    '() => this.count++',
    "() => this.logger.warn('a', load())",
    "async () => this.logger.warn('b')",
    "(x = load()) => this.logger.warn('c', x)",
  ]
  const source = inMethod(...arrows.map((arrow) => `    run(${arrow})`))

  arrows.forEach((arrow) => assert.equal(isLeftOut(source, arrow), false, arrow))
})

test('given a mutant with an optional chain, when split, then it is judged', () => {
  const arrow = '(e) => this.logger?.warn(e)'
  const source = inMethod(
    "    this.logger.debug('a', m.data?.name)",
    "    this.logger.warn('b', x?.y.z, list?.[0], run?.name)",
    "    if (user?.name) this.logger.info('c')",
    `    load().catch(${arrow})`
  )

  ;['m.data?.name', 'x?.y.z', 'list?.[0]', 'run?.name', 'user?.name'].forEach((text) =>
    assert.equal(isLeftOut(source, text), false, text)
  )
  assert.equal(isLeftOut(source, arrow), true)
  assert.equal(isLeftOut(source, "'a'"), true)
})

test('given an if that protects a read in its log call, when split, then its condition is judged', () => {
  const guards = [
    ['user', "if (user) this.logger.info('a', user.profile.name)"],
    ['host.logger', "if (host.logger) host.logger.info('b')"],
    ['index >= 0', "if (index >= 0) this.logger.info('c', list[index].name)"],
    ['this.user', "if (this.user) this.logger.info('d', this.user.name)"],
    ['!user', "if (!user) this.logger.info('e'); else this.logger.info('f', user.name)"],
  ]
  const source = [
    'type Host = { logger: ReturnType<typeof createLogger> }',
    inMethod(...guards.map(([, line]) => `    ${line}`)).replace('value: number', 'host: Host'),
  ].join('\n')

  guards.forEach(([condition, line]) => assert.equal(isLeftOut(source, condition, line), false, line))
})

test('given an if that protects no read in its log call, when split, then its condition is left out', () => {
  const source = inMethod("    if (this.count > value) this.logger.info('a', value, this.count, this.other.name)")

  assert.equal(isLeftOut(source, 'this.count > value'), true)
})

test('given a guard in an argument that protects a read, when split, then its mutants are judged', () => {
  const source = inMethod(
    "    this.logger.warn('a', a && a.b.c)",
    "    this.logger.warn('b', user ? user.name : 'none')",
    "    if (item && item.size > 1) this.logger.warn('c')",
    "    this.logger.warn('d', e && f.g, h ? i.j : k)"
  )

  assert.equal(isLeftOut(source, 'a && a.b.c'), false)
  assert.equal(isLeftOut(source, 'a', 'a && a.b.c'), false)
  assert.equal(isLeftOut(source, "user ? user.name : 'none'"), false)
  assert.equal(isLeftOut(source, 'user', "'b'"), false)
  assert.equal(isLeftOut(source, "'none'"), true)
  assert.equal(isLeftOut(source, 'item && item.size > 1'), false)
  assert.equal(isLeftOut(source, 'e && f.g'), true)
  assert.equal(isLeftOut(source, 'h ? i.j : k'), true)
})

test('given a guard whose value is read from, when split, then its mutants are judged', () => {
  const source = inMethod(
    "    this.logger.warn('a', (err || {}).message)",
    "    this.logger.warn('b', (user ?? fallback).name)",
    "    this.logger.warn('c', (ok ? admin : other)['name'])",
    "    this.logger.warn('d', ((first && second) as Item)!.id)",
    "    this.logger.warn('e', (left || right), list[index || 0])"
  )

  ;['err || {}', 'user ?? fallback', 'ok ? admin : other', 'first && second'].forEach((text) =>
    assert.equal(isLeftOut(source, text), false, text)
  )
  assert.equal(isLeftOut(source, 'ok'), false)
  assert.equal(isLeftOut(source, 'left || right'), true)
  assert.equal(isLeftOut(source, 'index || 0'), true)
})

test('given a block with an optional chain that only logs, when a mutant replaces it, then it is left out', () => {
  const block = "{\n      this.logger?.debug('a', user?.name)\n    }"
  const source = inMethod(`    if (value) ${block}`)

  assert.equal(isLeftOut(source, block), true)
  assert.equal(isLeftOut(source, 'user?.name'), false)
})

test('given a block that contains a log-only if, when a mutant replaces it, then it is left out', () => {
  const block = "{\n      if (user) this.logger.info('a', user.name)\n    }"
  const source = inMethod(`    for (const user of users) ${block}`)

  assert.equal(isLeftOut(source, block), true)
  assert.equal(isLeftOut(source, 'user', 'if ('), false)
})

test('given a handler that logs and returns, when split, then only its log call is left out', () => {
  const handler = "(e) => {\n      this.logger.error('a', e)\n      return of(value)\n    }"
  const source = inMethod(`    catchError(${handler})`)

  assert.equal(isLeftOut(source, "'a'"), true)
  assert.equal(isLeftOut(source, handler), false)
  assert.equal(isLeftOut(source, handler.slice(handler.indexOf('{'))), false)
  assert.equal(isLeftOut(source, 'of(value)'), false)
})

test('given an if that only logs in each branch, when split, then its condition is left out', () => {
  const source = inMethod(
    '    if (value > 1) this.logger.warn()',
    '    else if (value < 0) {',
    "      this.logger.info('a')",
    '    }'
  )

  assert.equal(isLeftOut(source, 'value > 1'), true)
  assert.equal(isLeftOut(source, 'value < 0'), true)
})

test('given an if that does more than log, when split, then its condition is judged', () => {
  const source = inMethod(
    "    if (value > 1) {\n      this.logger.warn('a')\n      return\n    }",
    "    if (value > 2) {\n      this.logger.error('b')\n      throw new Error()\n    }",
    "    if (value > 3) this.logger.info('c'); else this.count = 1",
    "    if (load(value)) this.logger.info('d')",
    '    if (value > 4) {\n    }'
  )

  ;['value > 1', 'value > 2', 'value > 3', 'load(value)', 'value > 4'].forEach((condition) =>
    assert.equal(isLeftOut(source, condition), false, condition)
  )
})

const SOURCE = inMethod("    this.logger.debug('a')", "    return 'b'")
const inLog = (extra) => mutantAt(at(SOURCE, "'a'"), extra)

test('given survivors in a log, when summarised, then they are only counted', () => {
  const killed = mutantAt(at(SOURCE, "'b'"), { status: 'Killed' })

  const summary = mutationSummary(reportOf(SOURCE, inLog(), inLog({ status: 'NoCoverage' }), killed))

  assert.match(summary, /\(1 of 1 mutants detected\)\n\nMutants in log calls left out: 2\.\n$/)
  assert.doesNotMatch(mutationSummary(reportOf(SOURCE, killed)), /left out/)
})

test('given only a survivor in a log, when checking files, then the count is printed and the exit code is 0', () => {
  const printed = []
  const options = { run: () => reportOf(SOURCE, inLog()), exists: () => true, print: (line) => printed.push(line) }

  const code = checkFiles([FILE], [], options)

  assert.equal(code, 0)
  assert.deepEqual(printed, ['a: mutants in log calls left out: 1', 'checked files: 1 of 1'])
})

test('given survivors in a log on a new line, when the pull request is checked, then it passes', () => {
  const places = []
  const staticMutant = inLog({ status: 'Ignored', static: true, coveredBy: [] })

  const { failed, text } = check({
    plan: { sources: [{ file: FILE, before: FILE, testsChanged: true }], unmatched: [], notMutated: [] },
    entries: [],
    linesOf: () => parseLines(`@@ -1,0 +5 @@\n+    this.logger.debug('a')\n`),
    mutateFiles: () => reportOf(SOURCE, inLog(), staticMutant, inLog({ status: 'Ignored' })),
    mutatePlaces: (list) => places.push(...list),
    mutateBase: (list) => places.push(...list),
  })

  assert.equal(failed, false)
  assert.deepEqual(places, [])
  assert.match(text, /No mutants to test\.\n\nMutants in log calls left out: 3\.\n$/)
})
