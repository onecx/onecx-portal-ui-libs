import { RuleTester } from '@typescript-eslint/rule-tester'
import { noLogicInTests } from './no-logic-in-tests.rule'

RuleTester.afterAll = afterAll

const ruleTester = new RuleTester()
const filename = 'example.spec.ts'

const valid = (code: string) => ({ filename, code })
const conditional = (code: string) => ({ filename, code, errors: [{ messageId: 'conditional' as const }] })
const loop = (code: string) => ({ filename, code, errors: [{ messageId: 'loop' as const }] })

ruleTester.run('no-logic-in-tests', noLogicInTests, {
  valid: [
    valid(`it("adds", () => { expect(1 + 1).toBe(2) })`),
    valid(`it.each([[1, 2], [2, 3]])("increments %i", (value, result) => { expect(value + 1).toBe(result) })`),
    valid(`it.each(values.map((value) => (value ? 1 : 2)))("case %i", (value) => { expect(value).toBeTruthy() })`),
    valid(`it(names.map((name) => (name ? "a" : "b")).join(), () => { expect(1).toBe(1) })`),
    valid(`it(titleOf(() => (named ? "a" : "b")), () => { expect(1).toBe(1) })`),
    valid(
      `describe("cases", () => { for (const value of [1, 2]) { it(String(value), () => { expect(value).toBeTruthy() }) } })`
    ),
    valid(`beforeEach(() => { if (supported) setup() })`),
    valid(`const createUser = (admin: boolean) => ({ role: admin ? "admin" : "user" })`),
    valid(`function waitForAll() { while (pending()) next() }`),
    valid(`matcher.test(value, () => { if (value) handle() })`),
    valid(`test.describe("group", () => { if (supported) setup() })`),
    valid(`it(createName(), () => createCallback())`),
    valid(`it[kind]('a', () => { if (value) check() })`),
    valid('text`a`("a", () => { if (value) check() })'),
    valid(`function check() { if (value) handle() }; it("a", () => { check() })`),
    valid(`const createUser = (admin) => (admin ? 1 : 2); it("a", withUser(createUser))`),
    valid(`function register(callback) { if (callback) it("a", callback) }`),
    valid(`const title = () => (named ? "a" : "b"); it(title, () => {})`),
    { filename: 'example.ts', code: `it("a", () => { if (value) check() })` },
    {
      filename: 'example.harness.ts',
      code: `export function checkAll(values) { for (const value of values) if (value) check(value) }`,
    },
  ],
  invalid: [
    conditional(`it("a", () => { if (value) check() })`),
    conditional(`it("a", () => { switch (value) { case 1: check() } })`),
    conditional(`it("a", () => { expect(value).toBe(first ? 1 : 2) })`),
    loop(`it("a", () => { for (let i = 0; i < 2; i++) check(i) })`),
    loop(`it("a", () => { for (const value of values) check(value) })`),
    loop(`it("a", () => { for (const key in values) check(key) })`),
    loop(`it("a", () => { while (pending()) next() })`),
    loop(`it("a", () => { do next(); while (pending()) })`),
    conditional(`test("a", async function () { if (value) check() })`),
    conditional(`fit("a", () => { if (value) check() })`),
    conditional(`it.only("a", () => { if (value) check() })`),
    conditional(`it.concurrent.each([1, 2])("a", (value) => { if (value) check() })`),
    conditional('test.each`a | b\n${1} | ${2}`("a", ({ a }) => { if (a) check() })'),
    conditional(`it.skipIf(process.env.CI)("a", () => { if (value) check() })`),
    conditional(`it["only"]("a", () => { if (value) check() })`),
    conditional(`it("a", fakeAsync(() => { if (value) check() }))`),
    conditional(`it("a", { retry: 1 }, () => { if (value) check() })`),
    conditional(`it("a", () => { service.load.mockImplementation((key) => (key === "a" ? 1 : 2)) })`),
    conditional(`function check() { if (value) handle() }; it("a", check)`),
    conditional(`it("a", check); function check() { if (value) handle() }`),
    conditional(`const check = () => { if (value) handle() }; it("a", check)`),
    loop(`const check = async function () { while (pending()) next() }; it.each([1])("a", check)`),
    { ...conditional(`it("a", () => { if (value) check() })`), filename: 'example.test.ts' },
    { ...loop(`it("a", () => { for (const value of values) check(value) })`), filename: 'example.harness.ts' },
  ],
})
