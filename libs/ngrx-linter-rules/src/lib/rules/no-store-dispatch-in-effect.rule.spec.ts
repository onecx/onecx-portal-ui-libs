import { RuleTester } from '@typescript-eslint/rule-tester'
import { noStoreDispatchInEffect } from './no-store-dispatch-in-effect.rule'

RuleTester.afterAll = afterAll

const errors = [{ messageId: 'noStoreDispatchInEffect' as const }]
const filename = '/app/effects.ts'

const effectClass = (members: string) => `
  class Effects {
    load$ = createEffect(() => of())
    ${members}
  }
`
const DISPATCHING_EFFECT = effectClass('run() { this.store.dispatch(a()) }')

new RuleTester().run('no-store-dispatch-in-effect without type information', noStoreDispatchInEffect, {
  valid: [
    {
      name: 'given a component without effects, when it dispatches, then nothing is reported',
      filename,
      code: 'class Component { save() { this.store.dispatch(a()) } }',
    },
    {
      name: 'given a function outside any class, when it dispatches, then nothing is reported',
      filename,
      code: 'function save(store) { store.dispatch(a()) }',
    },
    {
      name: 'given a class that only calls a function ending in createEffect, when it dispatches, then nothing is reported',
      filename,
      code: 'class Other { x = recreateEffect(); run() { this.store.dispatch(a()) } }',
    },
    {
      name: 'given a component after an effect class, when it dispatches, then nothing is reported',
      filename,
      code: `${effectClass('')}\nclass Component { save() { this.store.dispatch(a()) } }`,
    },
    {
      name: 'given an effect class, when super.dispatch is called, then nothing is reported',
      filename,
      code: effectClass('run() { super.dispatch(a()) }'),
    },
    {
      name: 'given an effect class, when a plain function dispatch is called, then nothing is reported',
      filename,
      code: effectClass('run() { dispatch(a()) }'),
    },
    {
      name: 'given an effect class, when another store method is called, then nothing is reported',
      filename,
      code: effectClass('run() { this.store.select(a) }'),
    },
    {
      name: 'given an effect class, when its own private dispatch method is called, then nothing is reported',
      filename,
      code: effectClass('#dispatch() {}\n run() { this.#dispatch() }'),
    },
    {
      name: 'given an effect that maps to actions, when the rule runs, then nothing is reported',
      filename,
      code: 'class Effects { load$ = createEffect(() => this.actions$.pipe(map(() => loaded()))) }',
    },
    ...['/app/effects.spec.ts', '/app/effects.TEST.ts', '/app/testing/effects.ts', '/app/mocks/effects.ts'].map(
      (testFile) => ({
        name: `given the test file ${testFile}, when an effect class dispatches, then nothing is reported`,
        filename: testFile,
        code: DISPATCHING_EFFECT,
      })
    ),
  ],
  invalid: [
    {
      name: 'given an effect class, when it dispatches on the store, then it is reported',
      filename,
      code: DISPATCHING_EFFECT,
      errors,
    },
    {
      name: 'given a createEffect call with a space before the bracket, when the class dispatches, then it is reported',
      filename,
      code: 'class Effects { load$ = createEffect (() => of()); run() { this.store.dispatch(a()) } }',
      errors,
    },
    {
      name: 'given a dispatch inside an effect pipeline, when the rule runs, then it is reported',
      filename,
      code: 'class Effects { load$ = createEffect(() => of().pipe(tap(() => this.store.dispatch(a())))) }',
      errors,
    },
    {
      name: 'given a method of an effect class, when it dispatches on a local store, then it is reported',
      filename,
      code: effectClass('run() { const store = inject(Store); store.dispatch(a()) }'),
      errors,
    },
    {
      name: 'given a class nested in an effect class, when it dispatches, then it is reported',
      filename,
      code: effectClass('build() { class Helper { run() { this.store.dispatch(a()) } } }'),
      errors,
    },
    {
      name: 'given a nested class before a method of an effect class, when that method dispatches, then it is reported',
      filename,
      code: effectClass('build() { class Helper {} }\n run() { this.store.dispatch(a()) }'),
      errors,
    },
    ...['/app/openapi.spec.ts.generated/effects.ts', '/app/testing-effects.ts'].map((productionFile) => ({
      name: `given the production file ${productionFile}, when an effect class dispatches, then it is reported`,
      filename: productionFile,
      code: DISPATCHING_EFFECT,
      errors,
    })),
  ],
})

const typedTester = new RuleTester({
  languageOptions: {
    parserOptions: { projectService: { allowDefaultProject: ['*.ts'] }, tsconfigRootDir: __dirname },
  },
})
const typed = { filename: 'effects.ts' }
const dispatchOn = (declarations: string, type: string) => `
  ${declarations}
  declare function createEffect(source: () => unknown): unknown
  export class Effects {
    load$ = createEffect(() => null)
    run(target: ${type}) { target.dispatch() }
  }
`

typedTester.run('no-store-dispatch-in-effect with type information', noStoreDispatchInEffect, {
  valid: [
    {
      ...typed,
      name: 'given a dispatcher that is no Store, when an effect class uses it, then nothing is reported',
      code: dispatchOn('declare class EventBus { dispatch(): void }', 'EventBus'),
    },
    {
      ...typed,
      name: 'given a union alias that is no Store, when an effect class uses it, then nothing is reported',
      code: dispatchOn('type Bus = { dispatch(): void; a?: 1 } | { dispatch(): void; b?: 1 }', 'Bus'),
    },
  ],
  invalid: [
    {
      ...typed,
      name: 'given a typed Store, when an effect class dispatches on it, then it is reported',
      code: dispatchOn('declare class Store { dispatch(): void }', 'Store'),
      errors,
    },
    {
      ...typed,
      name: 'given a dispatcher of type any, when an effect class uses it, then it is reported',
      code: dispatchOn('', 'any'),
      errors,
    },
  ],
})

describe('no-store-dispatch-in-effect', () => {
  it('given the rule, when eslint reads its metadata, then it describes a problem with its message', () => {
    expect(noStoreDispatchInEffect).toMatchObject({
      name: 'no-store-dispatch-in-effect',
      defaultOptions: [],
      meta: {
        type: 'problem',
        docs: {
          description: 'Disallow calling Store.dispatch() inside @ngrx/effects effect classes.',
          url: 'https://onecx.github.io/',
        },
        messages: { noStoreDispatchInEffect: 'Do not call Store.dispatch() inside an effect class.' },
      },
    })
  })
})
