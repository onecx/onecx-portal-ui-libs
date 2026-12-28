import { RuleTester } from '@typescript-eslint/rule-tester'
import { noFocusedOrSkippedTests } from './no-focused-or-skipped-tests.rule'

RuleTester.afterAll = afterAll

const ruleTester = new RuleTester()
const filename = 'example.spec.ts'

const valid = (code: string) => ({ filename, code })
const invalid = (code: string, name: string) => ({
  filename,
  code,
  errors: [{ messageId: 'focusedOrSkipped' as const, data: { name } }],
})

ruleTester.run('no-focused-or-skipped-tests', noFocusedOrSkippedTests, {
  valid: [
    valid(`it("a", () => {})`),
    valid(`describe.each([1, 2])("a", () => {})`),
    valid(`it.concurrent("a", () => {})`),
    valid(`it.skipIf(process.env.CI)("a", () => {})`),
    valid(`stream.skip(1)`),
    valid(`it[modifier]('a', () => {})`),
    valid(`class Queue { #only = 1; size() { return this.#only } }`),
    valid(`const fit = model.fit; expect(fit.quality).toBe(1)`),
    valid(`expect(layout.fit).toBe("cover")`),
    valid(`register(fit)`),
    { filename: 'example.ts', code: `it.only("a", () => {})` },
  ],
  invalid: [
    invalid(`it.only("a", () => {})`, 'only'),
    invalid(`test.skip("a", () => {})`, 'skip'),
    invalid(`it.todo("a")`, 'todo'),
    invalid(`describe.only("a", () => {})`, 'only'),
    invalid(`suite.skip("a", () => {})`, 'skip'),
    invalid(`it["skip"]("a", () => {})`, 'skip'),
    invalid('it[`skip`]("a", () => {})', 'skip'),
    invalid(`it.concurrent.only("a", () => {})`, 'only'),
    invalid(`describe.skip.each([1, 2])("a", () => {})`, 'skip'),
    invalid(`it.skipIf(process.env.CI).only("a", () => {})`, 'only'),
    invalid(`const run = supported ? it : it.skip`, 'skip'),
    invalid(`fit("a", () => {})`, 'fit'),
    invalid(`fit.each([1, 2])("a", () => {})`, 'fit'),
    invalid(`xit("a", () => {})`, 'xit'),
    invalid(`xtest("a", () => {})`, 'xtest'),
    invalid(`fdescribe("a", () => {})`, 'fdescribe'),
    invalid(`xdescribe("a", () => {})`, 'xdescribe'),
    { ...invalid(`it.only("a", () => {})`, 'only'), filename: 'example.test.ts' },
  ],
})
