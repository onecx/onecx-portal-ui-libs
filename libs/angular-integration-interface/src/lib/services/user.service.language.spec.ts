import { TestBed } from '@angular/core/testing'
import { UserProfile } from '@onecx/integration-interface'
import { DEFAULT_LANG } from '../api/constants'
import { UserService } from './user.service'

function createProfile(parts: Partial<UserProfile>): UserProfile {
  return { userId: 'user', person: {}, ...parts }
}

function createService(languages: string[]): UserService {
  vi.stubGlobal('navigator', { languages })
  return TestBed.inject(UserService)
}

async function expectLanguage(service: UserService, language: string) {
  await vi.waitFor(() => expect(service.lang$.getValue()).toBe(language))
}

const legacyLocale = (locale: string) => ({ accountSettings: { localeAndTimeSettings: { locale } } })

describe('UserService language', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('given a browser language, when the service starts, then it is the current language', () => {
    const service = createService(['de-DE'])

    expect(service.lang$.getValue()).toBe('de')
  })

  it('given no browser language, when the service starts, then the default language is used', () => {
    const service = createService([])

    expect(service.lang$.getValue()).toBe(DEFAULT_LANG)
  })

  it('given profile locales, when the profile is published, then the first general language is used', async () => {
    const service = createService(['de'])

    await service.profile$.publish(createProfile({ settings: { locales: ['fr-FR', 'fr'] } }))

    await expectLanguage(service, 'fr')
  })

  it('given locales without a general language, when the profile is published, then the default language is used', async () => {
    const service = createService(['de'])

    await service.profile$.publish(createProfile({ settings: { locales: ['fr-FR'] } }))

    await expectLanguage(service, DEFAULT_LANG)
  })

  it('given empty profile locales, when the profile is published, then the browser locales are used', async () => {
    const service = createService(['fr-CA'])
    vi.stubGlobal('navigator', { languages: ['it-IT'] })

    await service.profile$.publish(createProfile({ settings: { locales: [] } }))

    await expectLanguage(service, 'it')
  })

  it('given only account settings, when the profile is published, then their locale is used', async () => {
    const service = createService(['de'])

    await service.profile$.publish(createProfile(legacyLocale('es')))

    await expectLanguage(service, 'es')
  })

  it('given an account locale, when the old language setting is read, then it is returned', () => {
    const service = createService(['de'])

    expect(service.useOldLangSetting(createProfile(legacyLocale('es')))).toBe('es')
  })

  it('given no account locale, when the old language setting is read, then the browser language is returned', () => {
    const service = createService(['de_AT'])

    expect(service.useOldLangSetting(createProfile({}))).toBe('de')
  })

  it('given no locale at all, when the old language setting is read, then the default language is returned', () => {
    const service = createService([])

    expect(service.useOldLangSetting(createProfile({}))).toBe(DEFAULT_LANG)
  })
})
