import { BehaviorSubject } from 'rxjs'
import { DynamicLocaleId } from './dynamic-locale-id'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const userService = (lang: string) => ({ lang$: new BehaviorSubject<string>(lang) }) as any

describe('DynamicLocaleId', () => {
  it('should expose valueOf from the current user language', () => {
    expect(new DynamicLocaleId(userService('en')).valueOf()).toBe('en')
  })

  it('should expose length of the current user language', () => {
    expect(new DynamicLocaleId(userService('de'))).toHaveLength(2)
  })

  it('should proxy String.prototype methods onto the current language', () => {
    const locale = new DynamicLocaleId(userService('EN-gb'))
    expect((locale as any).toUpperCase()).toBe('EN-GB')
    expect((locale as any).startsWith('en')).toBe(false)
    expect((locale as any).slice(0, 2)).toBe('EN')
  })

  it('should not override valueOf or length with a proxy', () => {
    const locale = new DynamicLocaleId(userService('en'))
    expect(Object.prototype.hasOwnProperty.call(locale, 'valueOf')).toBe(false)
    expect(Object.prototype.hasOwnProperty.call(locale, 'length')).toBe(false)
  })
})
