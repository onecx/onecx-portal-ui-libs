import { Injector } from '@angular/core'
import { CONFIG_KEY, ConfigurationService } from '@onecx/angular-integration-interface'
import { KeycloakAuthService } from './keycloak-auth.service'

interface MockKeycloak {
  init: jest.Mock
  login: jest.Mock
  updateToken: jest.Mock
  token?: string
  idToken?: string
  refreshToken?: string
  tokenParsed?: { exp: number }
  authenticated?: boolean
  onAuthLogout?: () => void
  onTokenExpired?: () => void
}

let mockKeycloak: MockKeycloak

jest.mock('keycloak-js', () => ({
  __esModule: true,
  default: jest.fn().mockImplementation(() => mockKeycloak),
}))

function createService(properties: Partial<Record<CONFIG_KEY, string>> = {}) {
  const config: Partial<Record<CONFIG_KEY, string>> = {
    [CONFIG_KEY.KEYCLOAK_CLIENT_ID]: 'client',
    [CONFIG_KEY.KEYCLOAK_REALM]: 'realm',
    ...properties,
  }
  return Injector.create({
    providers: [
      KeycloakAuthService,
      { provide: ConfigurationService, useValue: { getProperty: (key: CONFIG_KEY) => Promise.resolve(config[key]) } },
    ],
  }).get(KeycloakAuthService)
}

function refreshToken(exp: number): string {
  return `header.${btoa(JSON.stringify({ exp }))}.signature`
}

beforeEach(() => {
  localStorage.clear()
  mockKeycloak = {
    init: jest.fn().mockResolvedValue(true),
    login: jest.fn().mockResolvedValue(undefined),
    updateToken: jest.fn().mockResolvedValue(true),
  }
})

describe('KeycloakAuthService stored tokens', () => {
  it('given stored tokens with a valid refresh token, when initializing, then the tokens are reused', async () => {
    const refresh = refreshToken(4102444800)
    localStorage.setItem('onecx_kc_token', 'access')
    localStorage.setItem('onecx_kc_idToken', 'id')
    localStorage.setItem('onecx_kc_refreshToken', refresh)
    const service = createService()

    await service.init()

    expect(mockKeycloak.init).toHaveBeenCalledWith(
      expect.objectContaining({ token: 'access', idToken: 'id', refreshToken: refresh })
    )
    expect(localStorage.getItem('onecx_kc_refreshToken')).toBe(refresh)
  })

  it('given stored tokens with an expired refresh token, when initializing, then the tokens are cleared', async () => {
    localStorage.setItem('onecx_kc_token', 'access')
    localStorage.setItem('onecx_kc_idToken', 'id')
    localStorage.setItem('onecx_kc_refreshToken', refreshToken(1))
    const service = createService()

    await service.init()

    expect(mockKeycloak.init).toHaveBeenCalledWith(
      expect.objectContaining({ token: undefined, idToken: undefined, refreshToken: undefined })
    )
    expect(localStorage.getItem('onecx_kc_token')).toBeNull()
    expect(localStorage.getItem('onecx_kc_idToken')).toBeNull()
    expect(localStorage.getItem('onecx_kc_refreshToken')).toBeNull()
  })

  it('given a stored refresh token without an access token, when initializing, then the partial state is retained', async () => {
    const refresh = refreshToken(1)
    localStorage.setItem('onecx_kc_idToken', 'id')
    localStorage.setItem('onecx_kc_refreshToken', refresh)
    const service = createService()

    await service.init()

    expect(mockKeycloak.init).toHaveBeenCalledWith(
      expect.objectContaining({ token: undefined, idToken: 'id', refreshToken: refresh })
    )
    expect(localStorage.getItem('onecx_kc_refreshToken')).toBe(refresh)
  })
})

describe('KeycloakAuthService token expiration', () => {
  it('given proactive refresh is enabled, when the token expires, then tokens are saved and refresh is triggered', async () => {
    const service = createService({ [CONFIG_KEY.KEYCLOAK_ON_TOKEN_EXPIRED_ENABLED]: 'true' })
    await service.init()
    mockKeycloak.token = 'access'

    mockKeycloak.onTokenExpired?.()
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(localStorage.getItem('onecx_kc_token')).toBe('access')
    expect(mockKeycloak.updateToken).toHaveBeenCalledWith()
  })

  it('given proactive refresh is disabled, when the token expires, then tokens are saved without refreshing', async () => {
    const service = createService()
    await service.init()
    mockKeycloak.token = 'access'

    mockKeycloak.onTokenExpired?.()
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(localStorage.getItem('onecx_kc_token')).toBe('access')
    expect(mockKeycloak.updateToken).not.toHaveBeenCalled()
  })

  it('given an expiry refresh is pending, when a request refresh starts, then it does not wait for the expiry refresh', async () => {
    const service = createService({ [CONFIG_KEY.KEYCLOAK_ON_TOKEN_EXPIRED_ENABLED]: 'true' })
    await service.init()
    mockKeycloak.authenticated = true
    let finishRefresh!: (value: boolean) => void
    mockKeycloak.updateToken.mockReturnValueOnce(new Promise<boolean>((resolve) => (finishRefresh = resolve)))
    mockKeycloak.updateToken.mockResolvedValueOnce(false)

    mockKeycloak.onTokenExpired?.()
    const requestRefresh = service.updateTokenIfNeeded()
    await new Promise((resolve) => setTimeout(resolve, 0))
    const callsWhilePending = mockKeycloak.updateToken.mock.calls.length
    finishRefresh(true)

    await expect(requestRefresh).resolves.toBe(false)
    expect(callsWhilePending).toBe(2)
  })
})

describe('KeycloakAuthService logout event', () => {
  it('given stored tokens, when logout occurs, then the tokens are cleared and login is requested', async () => {
    const service = createService()
    await service.init()
    localStorage.setItem('onecx_kc_token', 'access')
    localStorage.setItem('onecx_kc_idToken', 'id')
    localStorage.setItem('onecx_kc_refreshToken', 'refresh')

    mockKeycloak.onAuthLogout?.()

    expect(localStorage.getItem('onecx_kc_token')).toBeNull()
    expect(localStorage.getItem('onecx_kc_idToken')).toBeNull()
    expect(localStorage.getItem('onecx_kc_refreshToken')).toBeNull()
    expect(mockKeycloak.login).toHaveBeenCalled()
  })
})
