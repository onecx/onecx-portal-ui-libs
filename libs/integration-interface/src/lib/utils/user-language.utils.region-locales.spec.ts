import type { UserProfile } from '../topics/user-profile/v1/user-profile.model'
import { resolveProfileLanguage } from './user-language.utils'

const resolve = (profileLocales: string[], browserLocales: string[]) =>
  resolveProfileLanguage({ settings: { locales: profileLocales } } as UserProfile, 'xx', () => browserLocales)

describe('resolveProfileLanguage with region locales', () => {
  it('given a hyphenated profile locale, when resolving, then its language is used', () => {
    expect(resolve(['en-US'], [])).toBe('en')
  })

  it('given an underscored profile locale, when resolving, then its language is used', () => {
    expect(resolve(['de_DE'], [])).toBe('de')
  })

  it('given a region locale before a plain one, when resolving, then the first locale wins', () => {
    expect(resolve(['fr-FR', 'de'], [])).toBe('fr')
  })

  it('given no profile locales and a region browser locale, when resolving, then its language is used', () => {
    expect(resolve([], ['en-US'])).toBe('en')
  })

  it('given no locale with a two letter language, when resolving, then the default language is used', () => {
    expect(resolve(['fil-PH'], [])).toBe('xx')
  })
})
