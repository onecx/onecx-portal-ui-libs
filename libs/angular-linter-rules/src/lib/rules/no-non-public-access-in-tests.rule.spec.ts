import { RuleTester } from '@typescript-eslint/rule-tester'
import { noNonPublicAccessInTests } from './no-non-public-access-in-tests.rule'

RuleTester.afterAll = afterAll

const withTypeInformation = {
  languageOptions: {
    parserOptions: {
      projectService: { allowDefaultProject: ['*.ts'], defaultProject: 'tsconfig.json' },
      tsconfigRootDir: `${process.cwd()}/libs/angular-linter-rules`,
    },
  },
}
const ruleTester = new RuleTester(withTypeInformation as ConstructorParameters<typeof RuleTester>[0])
const filename = 'example.spec.ts'

const declarations = `
  class Counter {
    static #hidden = 0
    private static instances = 0
    private count = 0
    protected step = 1
    constructor(private readonly start: number) {}
    value = 0
    private reset() {}
  }
  class Special extends Counter { extra = true }
  interface CounterStub { value: number }
  interface OpenCounter { count: number }
  declare const counter: Counter
  declare const special: Special
  declare const optional: Counter | undefined
  declare const either: Counter | string
  declare const record: Record<string, number>
  declare const element: { dataset: Record<string, string | undefined> }
  declare const flags: Record<'ready', boolean>
  declare const key: "count"
`
const valid = (code: string) => ({ filename, code: `${declarations}${code}` })
const nonPublic = (code: string, name: string) => ({
  ...valid(code),
  errors: [{ messageId: 'nonPublicMember' as const, data: { name } }],
})
const anyCast = (code: string) => ({ ...valid(code), errors: [{ messageId: 'anyCast' as const }] })
const exposingCast = (code: string, name: string) => ({
  ...valid(code),
  errors: [{ messageId: 'exposingCast' as const, data: { name } }],
})

ruleTester.run('no-non-public-access-in-tests', noNonPublicAccessInTests, {
  valid: [
    valid(`counter.value`),
    valid(`counter["value"]`),
    valid(`record["count"]`),
    valid(`element.dataset["styleId"]`),
    valid(`process.env["HOME"]`),
    valid(`[1, 2][0]`),
    valid(`flags["ready"]`),
    valid('record[`${key}`]'),
    valid(`record[String(key)]`),
    valid(`class CounterHarness extends Counter { current() { return this["step"] } }`),
    valid(`counter as Counter`),
    valid(`const stub = { value: 1 } as unknown as Counter`),
    valid(`const stub = counter as unknown as CounterStub`),
    valid(`const same = counter as unknown as Special`),
    valid(`const id = key as unknown`),
    { filename: 'example.ts', code: `${declarations}(counter as any).reset(); counter["reset"]()` },
  ],
  invalid: [
    nonPublic(`counter["count"]`, 'count'),
    nonPublic('counter[`count`]', 'count'),
    nonPublic(`counter["step"]`, 'step'),
    nonPublic(`counter["start"]`, 'start'),
    nonPublic(`counter["reset"]()`, 'reset'),
    nonPublic(`Counter["instances"]`, 'instances'),
    nonPublic(`special["count"]`, 'count'),
    nonPublic(`optional?.["count"]`, 'count'),
    nonPublic(`(either as Counter | { count: number })["count"]`, 'count'),
    nonPublic(`function read<T extends Counter>(value: T) { return value["count"] }`, 'count'),
    anyCast(`(counter as any).reset()`),
    anyCast(`(<any>counter).reset()`),
    anyCast(`const stub = { value: 1 } as any`),
    exposingCast(`(counter as unknown as OpenCounter).count`, 'count'),
    exposingCast(`(<OpenCounter>(<unknown>counter)).count`, 'count'),
    { ...anyCast(`counter as any`), filename: 'example.test.ts' },
  ],
})

describe('no-non-public-access-in-tests without type information', () => {
  it('given a parser without a project, when a test file is linted, then the missing type information is reported', () => {
    const context = {
      filename,
      sourceCode: { parserServices: {} },
      languageOptions: {},
    } as unknown as Parameters<typeof noNonPublicAccessInTests.create>[0]

    expect(() => noNonPublicAccessInTests.create(context)).toThrow('requires type information')
  })
})
