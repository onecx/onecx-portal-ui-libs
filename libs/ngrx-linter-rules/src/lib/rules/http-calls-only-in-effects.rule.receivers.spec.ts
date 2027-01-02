import { RuleTester } from '@typescript-eslint/rule-tester'
import { httpCallsOnlyInEffects } from './http-calls-only-in-effects.rule'

RuleTester.afterAll = afterAll

const ruleTester = new RuleTester()

const errors = [{ messageId: 'httpCallsOnlyInEffects' }] as const
const inComponent = (members: string) => `@Component({}) class C { ${members} }`
const withClient = (type: string, statement: string) =>
  inComponent(`private client = inject(${type}); f() { ${statement} }`)
const withImport = (specifier: string, type: string) =>
  `import ${specifier} from './generated/api'; ${withClient(type, 'this.client.getUser()')}`

const verbs = ['get', 'post', 'put', 'patch', 'delete']
const generatedVerbs = ['getUser', 'post_user', 'putUser', 'patchUser', 'deleteUser']

ruleTester.run('http-calls-only-in-effects receivers', httpCallsOnlyInEffects, {
  valid: [
    { code: withClient('HttpClient', 'this.client.subscribe()') },
    { code: inComponent('userApiService = inject(UserApiService); f() { this.userApiService["find"]() }') },
    { code: inComponent('#client; client = inject(HttpClient); f() { this.#client.get() }') },
    { code: inComponent('#get() {} f() { this.http.#get() }') },
    { code: inComponent('f() { this.myhttp.get() }') },
    { code: withClient('HttpClient', 'other().get()').replace('private client', "'client'") },
    { code: inComponent('static {} [key: string]: unknown; f() { this.client.get() }') },
    {
      code: inComponent('userApiServiceFactory = inject(HttpClient); f() { this.userApiServiceFactory.find() }'),
    },
    { code: 'class C { f() {} }', languageOptions: { parser: require('espree') } },
    { code: withClient('HttpClient', 'this.client.forget()') },
    { code: withClient('HttpClient', 'this.client.widgetUser()') },
    { code: withClient('HttpClient', 'this.other.get()') },
    { code: withClient('HttpClient', 'get()') },
    { code: withClient('HttpClient', 'this.get()') },
    { code: withClient('HttpClient', 'other.client.get()') },
    { code: withClient('HttpClient', 'this[client].get.call()') },
    { code: withClient('HttpClientMock', 'this.client.get()') },
    { code: withClient('ApiClient', 'this.client.get()') },
    { code: withClient('ApiServiceFactory', 'this.client.get()') },
    { code: withClient('ControllerServiceFactory', 'this.client.get()') },
    { code: inComponent('private client = create(HttpClient); f() { this.client.get() }') },
    { code: inComponent('private client = di.inject(HttpClient); f() { this.client.get() }') },
    { code: inComponent('private client; f() { this.client.get() }') },
    { code: inComponent('private client = 1; f() { this.client.get() }') },
    { code: inComponent('private client = inject(); f() { this.client.get() }') },
    { code: inComponent('client(c: HttpClient) {} f() { this.c.get() }') },
    { code: inComponent('constructor(client: HttpClient[]) {} f() { this.client.get() }') },
    { code: inComponent('constructor(private client) {} f() { this.client.get() }') },
    { code: inComponent('constructor(private client: ng.HttpClient) {} f() { this.client.get() }') },
    { code: inComponent('constructor(private client: HttpClient = null) {} f() { this.client.get() }') },
    { code: inComponent('f() { this.httpCache.get() }') },
    { code: inComponent('f() { this.myhttpclients.get() }') },
    { code: inComponent('f() { this.http.subscribe() }') },
    { code: inComponent('f() { http.get() }') },
    { code: `import { User } from './model'; ${withClient('User', 'this.client.getUser()')}` },
    { code: `import * as User from './generated/api'; ${withClient('User', 'this.client.getUser()')}` },
    { filename: `${process.cwd()}/src/a.test.ts`, code: inComponent('f() { this.http.get() }') },
    { filename: `${process.cwd()}/src/testing/a.ts`, code: inComponent('f() { this.http.get() }') },
    { filename: `${process.cwd()}/src/mocks/a.ts`, code: inComponent('f() { this.http.get() }') },
    { filename: `${process.cwd()}/src/generated/a.ts`, code: inComponent('f() { this.http.get() }') },
  ],
  invalid: [
    ...verbs.map((verb) => ({ code: withClient('HttpClient', `this.client.${verb}()`), errors })),
    ...generatedVerbs.map((verb) => ({ code: withClient('UserApi', `this.client.${verb}()`), errors })),
    ...[...verbs, 'head', 'options', 'request'].map((verb) => ({
      code: inComponent(`f() { this.http.${verb}() }`),
      errors,
    })),
    { code: inComponent('f() { this.myHttpClient.get() }'), errors },
    { code: withImport('{ User }', 'User'), errors },
    { code: withImport('User', 'User'), errors },
    {
      code: `import { Gen } from './generated/api'; ${inComponent('Gen = inject(Gen); f() { this.Gen["get"]() }')}`,
      errors,
    },
    {
      code: `import { Gen } from './generated/api'; ${inComponent('constructor(private Gen: Gen) { Gen["get"]() }')}`,
      errors,
    },
    { code: inComponent('userApiService = inject(UserApiService); f() { this.userApiService.find() }'), errors },
    {
      code: `import { Client } from './generated/api'; ${inComponent(
        'Client = inject(HttpClient); f() { this.Client.find() }'
      )}`,
      errors,
    },
    { filename: `${process.cwd()}/src/a.spec.tsx`, code: inComponent('f() { this.http.get() }'), errors },
    { filename: `${process.cwd()}/src/a.test.tsx`, code: inComponent('f() { this.http.get() }'), errors },
  ],
})

describe('http-calls-only-in-effects metadata', () => {
  it('given the rule, when its metadata is read, then it describes the problem and links the documentation', () => {
    expect(httpCallsOnlyInEffects).toHaveProperty('name', 'http-calls-only-in-effects')
    expect(httpCallsOnlyInEffects.defaultOptions).toEqual([])
    expect(httpCallsOnlyInEffects.meta).toEqual({
      type: 'problem',
      docs: {
        description: 'Enforce that HTTP calls are performed in NgRx effects and not in Angular components.',
        url: 'https://onecx.github.io/',
      },
      schema: [],
      messages: {
        httpCallsOnlyInEffects: 'Perform HTTP calls in NgRx effects (classes using createEffect), not in components.',
      },
    })
  })
})
