import { formatDate } from '@angular/common'
import { ɵunregisterLocaleData } from '@angular/core'
import { UserService } from '@onecx/angular-integration-interface'
import { UserServiceMock } from '@onecx/angular-integration-interface/mocks'
import { appInitializer } from './locale-data-initializer.utils'

const loadingError = vi.hoisted(() => new Error('chunk not found'))

vi.mock('@onecx/angular-utils', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  localeLoaders: {
    de: () => import('@angular/common/locales/de').then((module) => module.default),
    it: () => import('@angular/common/locales/it'),
    xx: () => Promise.reject(loadingError),
  },
}))

const monday = new Date(2024, 0, 1, 12)

function initialize(language: string): Promise<void> {
  const userService = new UserServiceMock()
  const initialized = appInitializer(userService as unknown as UserService)()
  userService.lang$.next(language)
  return initialized
}

describe('appInitializer', () => {
  afterEach(() => {
    ɵunregisterLocaleData()
  })

  it('given a loader with plain data, when the user language arrives, then the locale is registered', async () => {
    await initialize('de')

    expect(formatDate(monday, 'EEEE', 'de')).toBe('Montag')
  })

  it('given a loader with a default export, when the user language arrives, then the locale is registered', async () => {
    await initialize('it')

    expect(formatDate(monday, 'EEEE', 'it')).toBe('lunedì')
  })

  it('given a language without a loader, when the user language arrives, then it resolves', async () => {
    await expect(initialize('zz')).resolves.toBeUndefined()
  })

  it('given a failing loader, when the user language arrives, then it resolves', async () => {
    await expect(initialize('xx')).resolves.toBeUndefined()
  })
})
