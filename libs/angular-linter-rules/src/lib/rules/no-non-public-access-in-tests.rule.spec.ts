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
  import { Counter } from './src/types/counter.fixture'
  import { FakeUrl as HarnessFakeUrl } from './src/types/fake-url.harness'
  class Special extends Counter { extra = true }
  class ParameterCounter { static #hidden = 0; constructor(private readonly start: number) {} }
  class OpenStep extends Counter { override step = 2 }
  class FakeUrl { private href = '' }
  declare const parameterCounter: ParameterCounter
  declare const key: 'count' | 'value'
  declare const spy: (target: never, name: string) => void
  interface CounterStub { value: number }
  interface OpenCounter { count: number }
  declare const counter: Counter
  declare const special: Special
  declare const optional: Counter | undefined
  declare const mixed: Counter | { count: number }
  declare const record: Record<string, number>
  declare const element: { dataset: Record<string, string | undefined> }
  declare const flags: Record<'ready', boolean>
`
const valid = (code: string) => ({ filename, code: `${declarations}${code}` })
const nonPublic = (code: string, name: string) => ({
  ...valid(code),
  errors: [{ messageId: 'nonPublicMember' as const, data: { name } }],
})
const anyCast = (code: string) => ({ ...valid(code), errors: [{ messageId: 'anyCast' as const }] })
const neverCast = (code: string) => ({ ...valid(code), errors: [{ messageId: 'neverCast' as const }] })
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
    valid(`class FakeCounter { private count = 1; read() { return this["count"] } }`),
    valid(`class Testable extends Counter { override step = 5 }`),
    valid(`counter as Counter`),
    valid(`const stub = { value: 1 } as unknown as Counter`),
    valid(`const stub = counter as unknown as CounterStub`),
    valid(`const same = counter as unknown as Special`),
    valid(`const id = key as unknown`),
    valid(`counter as object as { value: number }`),
    valid(`counter as unknown as { missing: number }`),
    valid(`counter as OpenCounter & Counter as unknown`),
    valid(`new FakeUrl() as unknown as URL`),
    valid(`new FakeUrl() as never`),
    valid(`new HarnessFakeUrl() as unknown as URL`),
    valid(`new HarnessFakeUrl() as never`),
    { ...valid(`new FakeUrl() as unknown as URL`), filename: 'example.harness.ts' },
    { ...valid(`class Testable extends Counter { next() { return this["step"] } }`), filename: 'example.harness.ts' },
    { ...valid(`counter as any`), filename: 'harness.ts' },
    { ...valid(`counter as any`), filename: 'example.harness.service.ts' },
    valid(`new FakeUrl() as unknown as Record<string, unknown>`),
    valid(`new URL("/") as unknown as Record<string, unknown>`),
    valid(`({ value: 1 }) as unknown as Record<string, unknown>`),
    valid(`spy({ value: 1 } as never, "value")`),
    valid(`const name = "value" as const; counter[name]`),
    { filename: 'example.ts', code: `${declarations}(counter as any).reset(); counter["reset"]()` },
  ],
  invalid: [
    nonPublic(`counter["count"]`, 'count'),
    nonPublic('counter[`count`]', 'count'),
    nonPublic(`counter["step"]`, 'step'),
    nonPublic(`parameterCounter["start"]`, 'start'),
    nonPublic(`counter["reset"]()`, 'reset'),
    nonPublic(`Counter["instances"]`, 'instances'),
    nonPublic(`special["count"]`, 'count'),
    nonPublic(`optional?.["count"]`, 'count'),
    nonPublic(`mixed["count"]`, 'count'),
    nonPublic(`function read<T extends Counter>(value: T) { return value["count"] }`, 'count'),
    nonPublic(`class Testable extends Counter { read() { return this["count"] } }`, 'count'),
    nonPublic(`class Testable extends Counter { callReset() { return this["reset"]() } }`, 'reset'),
    nonPublic(`class Testable extends Special { read = () => this["count"] }`, 'count'),
    anyCast(`(counter as any).reset()`),
    anyCast(`(<any>counter).reset()`),
    anyCast(`const stub = { value: 1 } as any`),
    exposingCast(`(counter as unknown as OpenCounter).count`, 'count'),
    exposingCast(`(<OpenCounter>(<unknown>counter)).count`, 'count'),
    exposingCast(`(counter as object as { count: number }).count`, 'count'),
    exposingCast(`(counter as object as unknown as OpenCounter).count`, 'count'),
    exposingCast(`(counter as unknown as OpenStep).step`, 'step'),
    exposingCast(`(counter as unknown as OpenCounter | undefined)?.count`, 'count'),
    exposingCast(`(counter as unknown as Record<'reset', () => void>).reset()`, 'reset'),
    exposingCast(`(counter as unknown as Record<string, any>)["reset"]()`, 'count'),
    exposingCast(`(counter as unknown as { [name: string]: unknown })["count"]`, 'count'),
    exposingCast(`(optional as unknown as OpenCounter).count`, 'count'),
    exposingCast(
      `class Fake extends Counter { private own = 1 }; (new Fake(1) as unknown as OpenCounter).count`,
      'count'
    ),
    neverCast(`spy(counter as never, "reset")`),
    neverCast(`spy(counter as unknown as never, "reset")`),
    nonPublic(`const name = "count" as const; counter[name]`, 'count'),
    nonPublic(`counter[key]`, 'count'),
    nonPublic(`new HarnessFakeUrl()["href"]`, 'href'),
    exposingCast(
      `class Fake extends HarnessFakeUrl { count = new Counter(1) }; (new Fake().count as unknown as OpenCounter).count`,
      'count'
    ),
    { ...anyCast(`counter as any`), filename: 'example.test.ts' },
    { ...anyCast(`counter as any`), filename: 'example.harness.ts' },
    { ...nonPublic(`counter["count"]`, 'count'), filename: 'example.harness.ts' },
    { ...exposingCast(`(counter as unknown as OpenCounter).count`, 'count'), filename: 'example.harness.ts' },
    { ...neverCast(`spy(counter as never, "reset")`), filename: 'example.harness.ts' },
    {
      ...nonPublic(`class Testable extends Counter { read() { return this["count"] } }`, 'count'),
      filename: 'example.harness.ts',
    },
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
