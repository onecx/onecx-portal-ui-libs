import { mergeDeep } from './deep-merge.utils'

describe('mergeDeep', () => {
  describe('object source value over a non-object target value', () => {
    it('given a string target value, when merged with an object source value, then the source object wins', () => {
      const target = { a: 'abc' }

      const result = mergeDeep(target, { a: { b: 1 } })

      expect(result).toEqual({ a: { b: 1 } })
    })

    it('given a null target value, when merged with an object source value, then the source object wins', () => {
      const target = { a: null }

      const result = mergeDeep(target, { a: { b: 1 } })

      expect(result).toEqual({ a: { b: 1 } })
    })

    it('given an array target value, when merged with an object source value, then the source object wins', () => {
      const target = { a: [1, 2] }

      const result = mergeDeep(target, { a: { b: 1 } })

      expect(result).toEqual({ a: { b: 1 } })
    })
  })

  describe('unchanged merge behavior', () => {
    it('given two objects at the same key, when merged, then keys of both survive and source values win on conflicts', () => {
      const target = { a: { b: 1, c: 2 } }

      const result = mergeDeep(target, { a: { b: 9 } })

      expect(result).toEqual({ a: { b: 9, c: 2 } })
    })

    it('given a primitive source value, when merged, then it overrides the target value', () => {
      const target = { a: { b: 1 } }

      const result = mergeDeep(target, { a: 2 })

      expect(result).toEqual({ a: 2 })
    })

    it('given an array source value, when merged, then it replaces the target value', () => {
      const target = { a: { b: 1 } }

      const result = mergeDeep(target, { a: [1, 2] })

      expect(result).toEqual({ a: [1, 2] })
    })

    it('given non-object inputs, when merged, then the target is returned as a copy', () => {
      const target = { a: 1 }

      const result = mergeDeep(target, undefined)

      expect(result).toEqual({ a: 1 })
      expect(result).not.toBe(target)
    })

    it('given two objects, when merged, then neither input is mutated', () => {
      const target = { a: { b: 1 } }
      const source = { a: { c: 2 } }

      mergeDeep(target, source)

      expect(target).toEqual({ a: { b: 1 } })
      expect(source).toEqual({ a: { c: 2 } })
    })
  })
})
