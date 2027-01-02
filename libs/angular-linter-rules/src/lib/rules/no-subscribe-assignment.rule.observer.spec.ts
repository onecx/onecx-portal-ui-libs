import { RuleTester } from '@typescript-eslint/rule-tester'
import { noSubscribeAssignment } from './no-subscribe-assignment.rule'

RuleTester.afterAll = afterAll

const ruleTester = new RuleTester()

const messageId = 'assignmentOutside'

ruleTester.run('no-subscribe-assignment observer objects and further callbacks', noSubscribeAssignment, {
  valid: [
    { code: 'o.subscribe({ next: v => { let a; a = v }, error: e => { let b; b = e }, complete() { let c; c = 1 } })' },
    { code: 'o.subscribe({ other: v => { this.x = v } })' },
    { code: 'o.subscribe({ [next]: v => { this.x = v } })' },
    { code: 'o.subscribe({ next: this.handleNext, ...observer })' },
    { code: 'o.subscribe(handleNext)' },
  ],
  invalid: [
    { code: 'o.subscribe({ next: v => { this.x = v } })', errors: [{ messageId }] },
    { code: 'o.subscribe({ error: function (e) { this.err = e } })', errors: [{ messageId }] },
    { code: 'o.subscribe({ complete() { this.done = true } })', errors: [{ messageId }] },
    { code: "o.subscribe({ 'next': v => { this.x = v } })", errors: [{ messageId }] },
    { code: 'o.subscribe(v => {}, e => { this.err = e })', errors: [{ messageId }] },
    { code: 'o.subscribe(v => {}, null, () => { this.done = true })', errors: [{ messageId }] },
    { code: 'o.subscribe(v => { this.x = v })', errors: [{ messageId }] },
    { code: 'o.subscribe(v => { this.x = v }, e => { this.err = e })', errors: [{ messageId }, { messageId }] },
  ],
})
