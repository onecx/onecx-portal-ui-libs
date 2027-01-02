import { RuleTester } from '@typescript-eslint/rule-tester'
import { noSubscribeAssignment } from './no-subscribe-assignment.rule'

RuleTester.afterAll = afterAll

const ruleTester = new RuleTester()

const messageId = 'assignmentOutside'
const error = { messageId } as const
const assigning = 'o.subscribe(v => { outer = v })'

const parserWithoutLiteralKeys = {
  parseForESLint(code: string, options: object) {
    const result = require('@typescript-eslint/parser').parseForESLint(code, options)
    const visitorKeys = { ...result.visitorKeys }
    delete visitorKeys.Literal
    return { ...result, visitorKeys }
  },
}

ruleTester.run('no-subscribe-assignment assignment targets', noSubscribeAssignment, {
  valid: [
    { code: 'o.subscribe(v => { const [a, , ...b] = v; let c, d; [c = 1, ...d] = v; ({ c, ...d } = v) })' },
    { code: 'o.subscribe(v => v = v + 1)' },
    { code: 'o.subscribe(v => { createTarget()!.value = v })' },
    { code: 'o.subscribe(v => { f() = v })' },
    { code: 'o.subscribe(v => { (a, b) = v })' },
    { code: 'o.subscribe(v => { (a ? b : c) = v })' },
    { code: 'o.subscribe(v => { [f()] = v })' },
    { code: 'o.subscribe(v => { ({ a: f() } = v) })' },
    { code: 'o.subscribe(v => { [...f()] = v })' },
    { code: 'o.subscribe(function () { arguments[0] = 1 })' },
    { code: 'o.subscribe(() => { arguments[0]++ })' },
    { code: 'o.subscribe(() => { x; 1 })', languageOptions: { parser: parserWithoutLiteralKeys } },
    { code: 'other(v => { this.x = v })' },
    { code: 'o.other(v => { this.x = v })' },
    { code: 'class A { #subscribe(f) {} run() { this.#subscribe(v => { this.x = v }) } }' },
  ],
  invalid: [
    { code: 'o.subscribe(v => { [first, , second] = v })', errors: [error, error] },
    { code: 'o.subscribe(v => { [...rest] = v })', errors: [error] },
    { code: 'o.subscribe(v => { [first = 1] = v })', errors: [error] },
    { code: 'o.subscribe(v => { ({ a: first, ...rest } = v) })', errors: [error, error] },
    { code: 'o.subscribe(v => { [this.a, outer.b] = v })', errors: [error, error] },
    { code: 'o.subscribe(v => { outer! = v })', errors: [error] },
    { code: 'o.subscribe(v => { (outer as number) = v })', errors: [error] },
    { code: 'o.subscribe(v => { (this as any).x = v })', errors: [error] },
    { code: 'o.subscribe(v => { (outer as any).a.x = v })', errors: [error] },
    { code: 'o.subscribe(v => { (outer satisfies object).x = v })', errors: [error] },
    { code: 'o.subscribe(v => { (<any>outer).x = v })', errors: [error] },
    { code: 'o.subscribe(v => { (outer satisfies number) = v })', errors: [error] },
    { code: 'o.subscribe(v => { (<number>outer) = v })', errors: [error] },
    { code: 'o.subscribe(() => { outer!++ })', errors: [error] },
    { code: 'o.subscribe(v => { later = v }); let later', errors: [error] },
    { code: 'o.subscribe(() => { Array = null })', errors: [error] },
    { code: 'o.subscribe(v => { call(() => { outer = v }) })', errors: [error] },
  ],
})

ruleTester.run('no-subscribe-assignment test files', noSubscribeAssignment, {
  valid: [
    { filename: `${process.cwd()}/src/a.spec.ts`, code: assigning },
    { filename: `${process.cwd()}/src/a.test.ts`, code: assigning },
    { filename: `${process.cwd()}/src/testing/a.ts`, code: assigning },
    { filename: `${process.cwd()}/src/mocks/a.ts`, code: assigning },
  ],
  invalid: [
    { filename: `${process.cwd()}/src/a.spec.tsx`, code: assigning, errors: [error] },
    { filename: `${process.cwd()}/src/a.test.tsx`, code: assigning, errors: [error] },
  ],
})

describe('no-subscribe-assignment metadata', () => {
  it('given the rule, when its metadata is read, then it describes the problem and links the documentation', () => {
    expect(noSubscribeAssignment).toHaveProperty('name', 'no-subscribe-assignment')
    expect(noSubscribeAssignment.defaultOptions).toEqual([])
    expect(noSubscribeAssignment.meta).toEqual({
      type: 'problem',
      docs: {
        description:
          'Warn when assigning inside an Observable subscribe callback to variables declared outside the callback (including class members).',
        url: 'https://github.com/onecx/onecx-portal-ui-libs/tree/main/libs/angular-linter-rules#no-subscribe-assignment',
      },
      schema: [],
      messages: {
        assignmentOutside:
          'Avoid assigning to outer-scope variables inside `subscribe`. Prefer `map/tap` + `async` pipe or return the value.',
      },
    })
  })
})
