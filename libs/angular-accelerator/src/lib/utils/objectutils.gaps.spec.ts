import { ObjectUtils } from './objectutils'

describe('ObjectUtils', () => {
  it('given a plain field, when resolving, then the property value is returned', () => {
    expect(ObjectUtils.resolveFieldData({ a: 1 }, 'a')).toBe(1)
  })

  it('given a dotted field, when resolving, then the nested value is returned', () => {
    expect(ObjectUtils.resolveFieldData({ a: { b: 1 } }, 'a.b')).toBe(1)
  })

  it('given a null value on the path, when resolving, then null is returned', () => {
    expect(ObjectUtils.resolveFieldData({ a: null }, 'a.b')).toBeNull()
  })

  it('given a missing property on the path, when resolving, then null is returned', () => {
    expect(ObjectUtils.resolveFieldData({}, 'a.b.c')).toBeNull()
  })

  it('given a missing plain field, when resolving, then undefined is returned', () => {
    expect(ObjectUtils.resolveFieldData({ a: 1 }, 'x')).toBeUndefined()
  })

  it('given a function as field, when resolving, then its result for the data is returned', () => {
    const double = (data: { n: number }) => data.n * 2

    expect(ObjectUtils.resolveFieldData({ n: 5 }, double)).toBe(10)
  })

  it('given no data, when resolving, then null is returned', () => {
    expect(ObjectUtils.resolveFieldData(null, 'a')).toBeNull()
  })

  it('given no field, when resolving, then null is returned', () => {
    expect(ObjectUtils.resolveFieldData({ a: 1 }, undefined)).toBeNull()
  })

  it('given a function, when checking for a function, then true is returned', () => {
    expect(ObjectUtils.isFunction(() => undefined)).toBe(true)
  })

  it('given an object without prototype, when checking for a function, then false is returned', () => {
    expect(ObjectUtils.isFunction(Object.create(null))).toBe(false)
  })

  it('given an object with only a call method, when checking for a function, then false is returned', () => {
    expect(ObjectUtils.isFunction({ call: () => undefined })).toBe(false)
  })

  it('given an object with only an apply method, when checking for a function, then false is returned', () => {
    expect(ObjectUtils.isFunction({ apply: () => undefined })).toBe(false)
  })

  it('given undefined, when checking for a function, then false is returned', () => {
    expect(ObjectUtils.isFunction(undefined)).toBe(false)
  })
})
