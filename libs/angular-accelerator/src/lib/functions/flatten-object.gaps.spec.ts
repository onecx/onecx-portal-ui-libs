import { flattenObject } from './flatten-object'

describe('flattenObject', () => {
  it('given an inherited property, when flattening, then only own properties are returned', () => {
    const source = Object.assign(Object.create({ inherited: 1 }) as Record<string, unknown>, { a: 2 })

    const result = flattenObject(source)

    expect(result).toStrictEqual({ a: 2 })
  })

  it('given arrays, dates and null, when flattening, then they stay values of their own key', () => {
    const source = { list: [1, 2], when: new Date(0), none: null }

    const result = flattenObject(source)

    expect(result).toStrictEqual({ list: [1, 2], when: new Date(0), none: null })
  })
})
