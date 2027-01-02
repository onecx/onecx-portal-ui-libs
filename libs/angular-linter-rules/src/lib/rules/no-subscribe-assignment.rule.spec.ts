import { RuleTester } from '@typescript-eslint/rule-tester'
import { noSubscribeAssignment } from './no-subscribe-assignment.rule'

RuleTester.afterAll = afterAll

const ruleTester = new RuleTester({
  languageOptions: {
    parser: require('@typescript-eslint/parser'),
    parserOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
    },
  },
} as unknown as any)

const messageId = 'assignmentOutside'

ruleTester.run('no-subscribe-assignment', noSubscribeAssignment, {
  valid: [
    {
      code: `
      import { of } from 'rxjs'

      function test() {
        of(1).subscribe((value) => {
          const local = value
          console.log(local)
        })
      }
      `,
    },
    {
      code: `
      import { of } from 'rxjs'

      function test() {
        let outer = 0
        of(1).subscribe((value) => {
          const outer = value
          console.log(outer)
        })
        console.log(outer)
      }
      `,
    },
    {
      code: `
      import { of } from 'rxjs'

      function test() {
        of({ a: 1 }).subscribe((value) => {
          const { a } = value
          console.log(a)
        })
      }
      `,
    },
    {
      code: `
      import { of } from 'rxjs'

      function test() {
        of(1).subscribe((value) => {
          if (value) {
            let resolve: (v: number) => void
            new Promise<number>((r) => {
              resolve = r
            })
          }
        })
      }
      `,
    },
    {
      filename: `${process.cwd()}/libs/angular-linter-rules/src/some.spec.ts`,
      code: `
      import { of } from 'rxjs'

      it('emits', () => {
        let result = 0
        of(1).subscribe((value) => (result = value))
      })
      `,
    },
    { code: 'o.subscribe(item => { item.seen = true })' },
    { code: 'o.subscribe(() => { const local = {}; local.a = 1 })' },
    { code: 'o.subscribe(() => { const local = { count: 0 }; local.count++ })' },
    { code: 'o.subscribe(v => { createTarget().value = v })' },
  ],
  invalid: [
    {
      code: `
      import { of } from 'rxjs'

      function test() {
        let outer: number | undefined
        of(1).subscribe((value) => {
          outer = value
        })
        console.log(outer)
      }
      `,
      errors: [{ messageId }],
    },
    {
      code: `
      import { of } from 'rxjs'

      class A {
        value?: number
        test() {
          of(1).subscribe((value) => {
            this.value = value
          })
        }
      }
      `,
      errors: [{ messageId }],
    },
    {
      code: `
      import { of } from 'rxjs'

      function test() {
        let outer = 0
        of(1).subscribe(function (value) {
          outer++
        })
        console.log(outer)
      }
      `,
      errors: [{ messageId }],
    },
    {
      code: `
      import { of } from 'rxjs'

      function test() {
        let outer = 0
        of(1).subscribe((value) => {
          ;({ outer } = { outer: value })
        })
        console.log(outer)
      }
      `,
      errors: [{ messageId }],
    },
    { code: 'o.subscribe(v => { outer.value = v })', errors: [{ messageId }] },
    { code: 'o.subscribe(v => { outer.a.b = v })', errors: [{ messageId }] },
    { code: 'o.subscribe(v => { outer!.value = v })', errors: [{ messageId }] },
    { code: 'o.subscribe(() => { outer.count++ })', errors: [{ messageId }] },
    { code: 'o.subscribe(v => { this.a.b = v })', errors: [{ messageId }] },
    { code: 'o.subscribe(() => { this.a.count++ })', errors: [{ messageId }] },
  ],
})
