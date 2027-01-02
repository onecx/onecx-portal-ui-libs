import { RuleTester } from '@typescript-eslint/rule-tester'
import { noSubscribeAssignment } from './no-subscribe-assignment.rule'

RuleTester.afterAll = afterAll

const ruleTester = new RuleTester()

const errors = [{ messageId: 'assignmentOutside' }] as const

ruleTester.run('no-subscribe-assignment callback-local variables', noSubscribeAssignment, {
  valid: [
    { code: 'o.subscribe(v => { if (v) { let y; y = 1 } })' },
    { code: 'o.subscribe(() => { for (let i = 0; i < 3; i++) {} })' },
    { code: 'o.subscribe(() => { function f() { let z; z = 1 } })' },
    { code: 'o.subscribe(v => { v = v + 1 })' },
  ],
  invalid: [
    { code: 'function f() { let outer; o.subscribe(v => { if (v) { outer = v } }) }', errors },
    { code: 'class A { f() { o.subscribe(v => { this.value = v }) } }', errors },
  ],
})
