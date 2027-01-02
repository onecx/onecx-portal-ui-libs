import { APP_INITIALIZER, type FactoryProvider } from '@angular/core'
import type { UserProfile } from '@onecx/integration-interface'
import { provideStandaloneProviders } from './expose-standalone.utils'

const publisher = () => ({ publish: vi.fn() })

async function initialize(userProfile?: Partial<UserProfile>) {
  const userService = { profile$: publisher(), permissionsTopic$: publisher() }
  const appStateService = { globalLoading$: publisher(), currentMfe$: publisher(), currentWorkspace$: publisher() }
  const config = userProfile && { userProfile }
  const initializer = provideStandaloneProviders(config).find(
    (provider) => 'provide' in provider && provider.provide === APP_INITIALIZER
  ) as FactoryProvider
  const configService = { init: vi.fn() }
  const themeService = { currentTheme$: publisher() }

  await initializer.useFactory(appStateService, userService, configService, themeService, config)()
  return userService
}

async function publishedProfile(userProfile?: Partial<UserProfile>): Promise<UserProfile> {
  const userService = await initialize(userProfile)
  return userService.profile$.publish.mock.calls[0][0]
}

const defaultSettings = {
  localeAndTimeSettings: { locale: 'en' },
  layoutAndThemeSettings: { menuMode: 'HORIZONTAL', colorScheme: 'AUTO' },
}

describe('standalone user profile', () => {
  it('given no config, when initialized, then the default profile is published', async () => {
    const profile = await publishedProfile()

    expect(profile).toEqual({ person: {}, userId: 'standaloneMockUser', accountSettings: defaultSettings })
  })

  it('given only a timezone, when initialized, then the other defaults are kept', async () => {
    const profile = await publishedProfile({ accountSettings: { localeAndTimeSettings: { timezone: 'UTC' } } })

    expect(profile.accountSettings).toEqual({
      ...defaultSettings,
      localeAndTimeSettings: { locale: 'en', timezone: 'UTC' },
    })
  })

  it('given a locale, when initialized, then it replaces the default locale', async () => {
    const profile = await publishedProfile({ accountSettings: { localeAndTimeSettings: { locale: 'de' } } })

    expect(profile.accountSettings?.localeAndTimeSettings).toEqual({ locale: 'de' })
  })

  it('given only a color scheme, when initialized, then the default menu mode is kept', async () => {
    const profile = await publishedProfile({ accountSettings: { layoutAndThemeSettings: { colorScheme: 'DARK' } } })

    expect(profile.accountSettings?.layoutAndThemeSettings).toEqual({ menuMode: 'HORIZONTAL', colorScheme: 'DARK' })
  })

  it('given other account settings, when initialized, then they are kept next to the defaults', async () => {
    const privacySettings = { hideMyProfile: true }

    const profile = await publishedProfile({ accountSettings: { privacySettings } })

    expect(profile.accountSettings).toEqual({ ...defaultSettings, privacySettings })
  })

  it('given top level profile values, when initialized, then they are kept and override the defaults', async () => {
    const profile = await publishedProfile({ userId: 'jane', organization: 'onecx' })

    expect(profile).toEqual({ person: {}, userId: 'jane', organization: 'onecx', accountSettings: defaultSettings })
  })
})

describe('standalone permissions default', () => {
  it('given no configured permissions, when initialized, then an empty list is published', async () => {
    const userService = await initialize()

    expect(userService.permissionsTopic$.publish).toHaveBeenCalledWith([])
  })
})
