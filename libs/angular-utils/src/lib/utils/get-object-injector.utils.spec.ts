import { Injector } from '@angular/core'
import { getInjector } from './get-object-injector.utils'

function createInjector(): Injector {
  return Injector.create({ providers: [] })
}

describe('getInjector', () => {
  it.each(['injector', '_injector', '__injector', '___injector'])(
    'given an object with only %s, when resolved, then that injector is returned',
    (property) => {
      const injector = createInjector()

      expect(getInjector({ [property]: injector })).toBe(injector)
    }
  )

  it.each([
    ['injector', '_injector'],
    ['_injector', '__injector'],
    ['__injector', '___injector'],
  ])('given an object with %s and %s, when resolved, then the former wins', (preferred, other) => {
    const injector = createInjector()

    expect(getInjector({ [other]: createInjector(), [preferred]: injector })).toBe(injector)
  })

  it('given an object without an injector, when resolved, then undefined is returned', () => {
    expect(getInjector({})).toBeUndefined()
  })

  it.each([null, undefined])('given %s as the object, when resolved, then undefined is returned', (object) => {
    expect(getInjector(object)).toBeUndefined()
  })
})
