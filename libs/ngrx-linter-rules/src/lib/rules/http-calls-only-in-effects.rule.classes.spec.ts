import { RuleTester } from '@typescript-eslint/rule-tester'
import { httpCallsOnlyInEffects } from './http-calls-only-in-effects.rule'

RuleTester.afterAll = afterAll

const ruleTester = new RuleTester()

const errors = [{ messageId: 'httpCallsOnlyInEffects' }] as const
const component = '@Component({})'
const call = 'load() { this.http.get("/a") }'

ruleTester.run('http-calls-only-in-effects class forms', httpCallsOnlyInEffects, {
  valid: [
    { code: `const C = class { ${call} }` },
    { code: `@Injectable() class C { ${call} }` },
    { code: `@Component class C { ${call} }` },
    { code: `@ng.Component({}) class C { ${call} }` },
    { code: `const C = ${component} class {}; class S { ${call} }` },
    { code: `${component} class C {}; class S { ${call} }` },
    { code: `const C = ${component} class {}; this.http.get("/a")` },
    { code: `${component} class C { e = createEffect(() => 1); ${call} }` },
    { code: `const C = ${component} class { e = createEffect (() => 1); ${call} }` },
    { code: `class E { e = createEffect(() => 1); make() { return ${component} class { ${call} } } }` },
    { code: `${component} class C { e = createEffect(() => 1); make() { return class { ${call} } } }` },
    {
      code: `${component} class C { client = inject(HttpClient); make() { return class { f() { this.client.get() } } } }`,
    },
  ],
  invalid: [
    { code: `const C = ${component} class { ${call} }`, errors },
    { code: `const C = ${component} class { constructor(private client: HttpClient) { client.get("/a") } }`, errors },
    { code: `${component} class C { make() { return class { ${call} } } }`, errors },
    { code: `${component} class C { make() { return class {} } ${call} }`, errors },
  ],
})
