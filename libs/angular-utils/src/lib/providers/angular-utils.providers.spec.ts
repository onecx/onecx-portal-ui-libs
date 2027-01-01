import { formatDate } from '@angular/common'
import { ApplicationInitStatus, LOCALE_ID, ɵunregisterLocaleData } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { UserService } from '@onecx/angular-integration-interface'
import { UserServiceMock, provideUserServiceMock } from '@onecx/angular-integration-interface/mocks'
import { PermissionService } from '../services/permission.service'
import { provideAngularUtils } from './angular-utils.providers'

const loadingError = vi.hoisted(() => new Error('chunk not found'))

vi.mock('../utils/angular-locales', () => ({
  localeLoaders: {
    de: () => import('@angular/common/locales/de').then((module) => module.default),
    it: () => import('@angular/common/locales/it'),
    xx: () => Promise.reject(loadingError),
  },
}))

const monday = new Date(2024, 0, 1, 12)

async function initialize(language: string): Promise<UserServiceMock> {
  const userService = new UserServiceMock()
  userService.lang$.next(language)
  TestBed.configureTestingModule({
    providers: [provideUserServiceMock(), { provide: UserService, useValue: userService }, provideAngularUtils()],
  })
  await TestBed.inject(ApplicationInitStatus).donePromise
  return userService
}

describe('provideAngularUtils', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  })

  afterEach(() => {
    vi.restoreAllMocks()
    ɵunregisterLocaleData()
  })

  it('given the providers, when PermissionService is injected, then an instance is returned', async () => {
    await initialize('en')

    expect(TestBed.inject(PermissionService)).toBeInstanceOf(PermissionService)
  })

  it('given an injected LOCALE_ID, when the language changes, then its value follows', async () => {
    const userService = await initialize('de')
    const localeId = TestBed.inject(LOCALE_ID)
    const first = localeId.valueOf()

    userService.lang$.next('fr')

    expect(first).toBe('de')
    expect(localeId.valueOf()).toBe('fr')
  })

  it('given a loader with plain data, when the app is initialized, then the locale is registered', async () => {
    await initialize('de')

    expect(formatDate(monday, 'EEEE', 'de')).toBe('Montag')
  })

  it('given a loader with a default export, when the app is initialized, then the locale is registered', async () => {
    await initialize('it')

    expect(formatDate(monday, 'EEEE', 'it')).toBe('lunedì')
  })

  it('given a language without a loader, when the app is initialized, then no warning is logged', async () => {
    await initialize('zz')

    expect(console.warn).not.toHaveBeenCalled()
  })

  it('given a failing loader, when the app is initialized, then it resolves with a warning', async () => {
    await initialize('xx')

    expect(console.warn).toHaveBeenCalledWith(
      "Could not load locale data for 'xx'. Angular pipes may not format correctly.",
      loadingError
    )
  })
})
