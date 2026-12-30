import { Injector } from '@angular/core'
import { CONFIG_KEY, ConfigurationService } from '@onecx/angular-integration-interface'
import Keycloak from 'keycloak-js'
import { KeycloakAuthService } from './keycloak-auth.service'

jest.mock('keycloak-js', () => ({ __esModule: true, default: jest.fn() }))

const keycloakCtor = jest.requireMock('keycloak-js').default as jest.Mock

const encodeRefreshToken = (exp: number) => `.${Buffer.from(JSON.stringify({ exp })).toString('base64')}`

interface KeycloakStub {
  init: jest.Mock
  login: jest.Mock
  updateToken: jest.Mock
  token?: string
  idToken?: string
  refreshToken?: string
  authenticated: boolean
  tokenParsed?: { exp: number }
  onAuthError: jest.Mock
  onAuthLogout: jest.Mock
  onAuthRefreshSuccess: jest.Mock
  onAuthRefreshError: jest.Mock
  onAuthSuccess: jest.Mock
  onTokenExpired: jest.Mock
  onActionUpdate: jest.Mock
  onReady: jest.Mock
}

const createKeycloakStub = (): KeycloakStub => ({
  init: jest.fn().mockResolvedValue(true),
  login: jest.fn().mockResolvedValue(undefined),
  updateToken: jest.fn().mockResolvedValue(true),
  token: 'new-token',
  idToken: 'new-id-token',
  refreshToken: 'new-refresh-token',
  authenticated: true,
  tokenParsed: { exp: 2000000000 },
  onAuthError: jest.fn(),
  onAuthLogout: jest.fn(),
  onAuthRefreshSuccess: jest.fn(),
  onAuthRefreshError: jest.fn(),
  onAuthSuccess: jest.fn(),
  onTokenExpired: jest.fn(),
  onActionUpdate: jest.fn(),
  onReady: jest.fn(),
})

const createFixture = (properties: Record<string, string> = {}) => {
  const keycloak = createKeycloakStub()
  keycloakCtor.mockImplementation(function () {
    return keycloak as unknown as Keycloak
  })
  const configServiceStub = {
    getProperty: jest.fn(async (key: CONFIG_KEY) => {
      if (key === CONFIG_KEY.KEYCLOAK_CLIENT_ID) return 'client-id'
      if (key === CONFIG_KEY.KEYCLOAK_REALM) return 'realm'
      if (key === CONFIG_KEY.KEYCLOAK_URL) return 'https://keycloak.example.com'
      return properties[key]
    }),
  }
  const service = Injector.create({
    providers: [KeycloakAuthService, { provide: ConfigurationService, useValue: configServiceStub }],
  }).get(KeycloakAuthService)
  return { keycloak, service }
}

beforeEach(() => {
  jest.clearAllMocks()
  localStorage.clear()
})

describe('KeycloakAuthService.init, given an initialized service', () => {
  it('when a stored refresh token is expired, then stored tokens are cleared and not passed to init', async () => {
    localStorage.setItem('onecx_kc_token', 'old-token')
    localStorage.setItem('onecx_kc_idToken', 'old-id')
    localStorage.setItem('onecx_kc_refreshToken', encodeRefreshToken(1))
    const { keycloak, service } = createFixture()

    await service.init()

    expect(keycloak.init.mock.calls[0][0]).toEqual(
      expect.objectContaining({ token: undefined, idToken: undefined, refreshToken: undefined })
    )
    expect(localStorage.getItem('onecx_kc_refreshToken')).toBeNull()
  })

  it('when keycloak-js cannot be constructed, then init rejects with a descriptive error', async () => {
    const { service } = createFixture()
    keycloakCtor.mockImplementation(function () {
      throw new Error('boom')
    })

    await expect(service.init()).rejects.toThrow('Could not load keycloak-js library')
  })
})

describe('KeycloakAuthService, given an initialized service and rotated tokens', () => {
  it('when the auth success events fire, then the tokens are persisted to local storage', async () => {
    const { keycloak, service } = createFixture()
    await service.init()

    keycloak.onAuthSuccess()
    keycloak.onAuthRefreshSuccess()

    expect(localStorage.getItem('onecx_kc_token')).toBe('new-token')
    expect(localStorage.getItem('onecx_kc_idToken')).toBe('new-id-token')
    expect(localStorage.getItem('onecx_kc_refreshToken')).toBe('new-refresh-token')
  })

  it('when the auth success events fire without a parsed token, then the tokens are still persisted', async () => {
    const { keycloak, service } = createFixture()
    await service.init()
    keycloak.tokenParsed = undefined

    keycloak.onAuthSuccess()
    keycloak.onAuthRefreshSuccess()

    expect(localStorage.getItem('onecx_kc_token')).toBe('new-token')
  })

  it('when onAuthError fires, then the rotated tokens are persisted to local storage', async () => {
    const { keycloak, service } = createFixture()
    await service.init()
    keycloak.token = 'rotated-token'

    keycloak.onAuthError({ error: 'access_denied', error_description: 'denied' })

    expect(localStorage.getItem('onecx_kc_token')).toBe('rotated-token')
  })

  it('when onActionUpdate fires, then the rotated tokens are persisted to local storage', async () => {
    const { keycloak, service } = createFixture()
    await service.init()
    keycloak.token = 'rotated-token'

    keycloak.onActionUpdate('success')

    expect(localStorage.getItem('onecx_kc_token')).toBe('rotated-token')
  })

  it('when onReady fires, then the rotated tokens are persisted to local storage', async () => {
    const { keycloak, service } = createFixture()
    await service.init()
    keycloak.token = 'rotated-token'

    keycloak.onReady(true)

    expect(localStorage.getItem('onecx_kc_token')).toBe('rotated-token')
  })
})

describe('KeycloakAuthService.init, given silent SSO is enabled', () => {
  let baseElement: HTMLBaseElement

  beforeEach(() => {
    baseElement = document.createElement('base')
    baseElement.href = 'http://localhost/app/'
    document.head.appendChild(baseElement)
  })

  afterEach(() => {
    baseElement.remove()
  })

  it('when init runs, then the silent check sso redirect uri is passed to keycloak', async () => {
    const { keycloak, service } = createFixture({ [CONFIG_KEY.KEYCLOAK_ENABLE_SILENT_SSO]: 'true' })

    await service.init()

    expect(keycloak.init.mock.calls[0][0]).toEqual(
      expect.objectContaining({ silentCheckSsoRedirectUri: expect.stringContaining('/assets/silent-check-sso.html') })
    )
  })
})

describe('KeycloakAuthService, given an initialized service and a logout', () => {
  it('when logout event fires, then stored tokens are cleared and login is triggered', async () => {
    const { keycloak, service } = createFixture()
    await service.init()
    localStorage.setItem('onecx_kc_token', 'x')

    keycloak.onAuthLogout()

    expect(localStorage.getItem('onecx_kc_token')).toBeNull()
    expect(keycloak.login).toHaveBeenCalledTimes(1)
  })
})

describe('KeycloakAuthService, given an initialized service and a refresh error', () => {
  it.each([
    ['enabled', 'true', 1],
    ['disabled', 'false', 0],
  ])('when refresh error fires and re-login is %s, then login is called %d time(s)', async (_n, value, calls) => {
    const { keycloak, service } = createFixture({ [CONFIG_KEY.KEYCLOAK_ON_AUTH_REFRESH_ERROR_ENABLED]: value })
    await service.init()

    keycloak.onAuthRefreshError()

    expect(keycloak.login).toHaveBeenCalledTimes(calls)
  })
})

describe('KeycloakAuthService, given an initialized service and an expired token', () => {
  it.each([
    ['enabled', 'true', 1],
    ['disabled', 'false', 0],
  ])(
    'when token expires and proactive refresh is %s, then updateToken is called %d time(s)',
    async (_n, value, calls) => {
      const { keycloak, service } = createFixture({ [CONFIG_KEY.KEYCLOAK_ON_TOKEN_EXPIRED_ENABLED]: value })
      await service.init()

      keycloak.onTokenExpired()
      keycloak.tokenParsed = undefined
      keycloak.onTokenExpired()
      await new Promise((resolve) => setTimeout(resolve, 0))

      expect(keycloak.updateToken).toHaveBeenCalledTimes(calls * 2)
    }
  )
})

describe('KeycloakAuthService.updateTokenIfNeeded, given an initialized service', () => {
  it('when it runs while authenticated, then it returns the refresh result of keycloak, with or without a parsed token', async () => {
    const { keycloak, service } = createFixture()
    await service.init()
    keycloak.updateToken.mockResolvedValueOnce(true).mockResolvedValueOnce(false)

    await expect(service.updateTokenIfNeeded()).resolves.toBe(true)
    keycloak.tokenParsed = undefined
    await expect(service.updateTokenIfNeeded()).resolves.toBe(false)
  })

  it('when a min validity is configured, then keycloak refreshes the token with it', async () => {
    const { keycloak, service } = createFixture({ [CONFIG_KEY.KEYCLOAK_UPDATE_TOKEN_MIN_VALIDITY]: '30' })
    await service.init()

    await service.updateTokenIfNeeded()

    expect(keycloak.updateToken).toHaveBeenCalledWith(30)
  })

  it('when it runs while not authenticated, then login is called and false returned', async () => {
    const { keycloak, service } = createFixture()
    await service.init()
    keycloak.authenticated = false

    await expect(service.updateTokenIfNeeded()).resolves.toBe(false)
    expect(keycloak.login).toHaveBeenCalled()
  })
})
