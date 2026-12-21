import { getFragmentPrefix, parseFragmentParams } from './fragment-params'

describe('getFragmentPrefix', () => {
  it('should return the part before the first "?" plus "?"', () => {
    expect(getFragmentPrefix('search?name=x')).toBe('search?')
  })

  it('should keep values containing "?" intact', () => {
    expect(getFragmentPrefix('search?q=a?b')).toBe('search?')
  })

  it('should return the fragment itself with "?" when there is no separator', () => {
    expect(getFragmentPrefix('search')).toBe('search?')
  })
})

describe('parseFragmentParams', () => {
  it('parses the params after the first "?" into a record', () => {
    expect(parseFragmentParams('search?name=x')).toEqual({ name: 'x' })
  })

  it('collects repeated keys into arrays', () => {
    expect(parseFragmentParams('search?status=A&status=B')).toEqual({ status: ['A', 'B'] })
  })

  it('collects a key that appears three times into an array of three values', () => {
    expect(parseFragmentParams('search?ids=1&ids=2&ids=3')).toEqual({ ids: ['1', '2', '3'] })
  })

  it('keeps a value containing "?" intact', () => {
    expect(parseFragmentParams('search?q=a?b')).toEqual({ q: 'a?b' })
  })

  it('returns an empty record for a fragment without "?"', () => {
    expect(parseFragmentParams('search')).toEqual({})
  })

  it('returns an empty record for a fragment that is only a "?"', () => {
    expect(parseFragmentParams('search?')).toEqual({})
  })

  it('returns an empty record for an empty fragment', () => {
    expect(parseFragmentParams('')).toEqual({})
  })

  it('parses inherited names such as "constructor" and "toString" into plain strings', () => {
    expect(parseFragmentParams('search?constructor=x&toString=y')).toEqual({
      constructor: 'x',
      toString: 'y',
    })
  })

  it('returns a record without a prototype when the fragment contains a "?"', () => {
    const params = parseFragmentParams('search?name=x')

    expect(Object.getPrototypeOf(params)).toBeNull()
    expect(Object.prototype.hasOwnProperty.call(params, 'name')).toBe(true)
  })

  it('treats "__proto__" as an own property instead of setting the prototype', () => {
    const params = parseFragmentParams('search?__proto__=x')

    expect(Object.keys(params)).toEqual(['__proto__'])
    expect(Object.prototype.hasOwnProperty.call(params, '__proto__')).toBe(true)
    expect(params['__proto__']).toBe('x')
  })

  it('collects a repeated "__proto__" key into an array', () => {
    const params = parseFragmentParams('search?__proto__=x&__proto__=y')

    expect(Object.keys(params)).toEqual(['__proto__'])
    expect(params['__proto__']).toEqual(['x', 'y'])
  })
})
