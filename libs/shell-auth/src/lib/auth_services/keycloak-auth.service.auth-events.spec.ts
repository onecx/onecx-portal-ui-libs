import { CONFIG_KEY } from '@onecx/angular-integration-interface'
import { createKeycloakAuthService } from './keycloak-auth.service-factory.test-helpers'

interface MockKeycloak {
  init: jest.Mock
  login: jest.Mock
  updateToken: jest.Mock
  token?: string
  idToken?: string
  refreshToken?: string
  tokenParsed?: { exp: number }
  authenticated?: boolean
  onAuthError?: (errorData: unknown) => void
  onAuthRefreshSuccess?: () => void
  onAuthRefreshError?: () => void
  onAuthSuccess?: () => void
  onTokenExpired?: () => void
  onActionUpdate?: (state: string) => void
  onReady?: (authenticated: boolean) => void
}

let mockKeycloak: MockKeycloak

jest.mock('keycloak-js', () => ({
  __esModule: true,
  default: jest.fn().mockImplementation(() => mockKeycloak),
}))

beforeEach(() => {
  localStorage.clear()
  mockKeycloak = {
    init: jest.fn().mockResolvedValue(true),
    login: jest.fn().mockResolvedValue(undefined),
    updateToken: jest.fn().mockResolvedValue(true),
    token: 'access',
    idToken: 'id',
    refreshToken: 'refresh',
  }
})

describe('KeycloakAuthService authentication events', () => {
  it('given an authentication error, when it is reported, then the current tokens are stored', async () => {
    await createKeycloakAuthService().init()

    mockKeycloak.onAuthError?.({ error: 'invalid_grant' })

    expect(localStorage.getItem('onecx_kc_token')).toBe('access')
  })

  it.each([[{ exp: 4102444800 }], [undefined]])(
    'given a successful authentication with parsed token %j, when it is reported, then the current tokens are stored',
    async (tokenParsed) => {
      mockKeycloak.tokenParsed = tokenParsed
      await createKeycloakAuthService().init()

      mockKeycloak.onAuthSuccess?.()

      expect(localStorage.getItem('onecx_kc_idToken')).toBe('id')
    }
  )

  it.each([[{ exp: 4102444800 }], [undefined]])(
    'given a silent token refresh with parsed token %j, when it succeeds, then the refreshed tokens are stored',
    async (tokenParsed) => {
      mockKeycloak.tokenParsed = tokenParsed
      await createKeycloakAuthService().init()
      mockKeycloak.token = 'refreshed'

      mockKeycloak.onAuthRefreshSuccess?.()

      expect(localStorage.getItem('onecx_kc_token')).toBe('refreshed')
    }
  )

  it('given a parsed token, when the token expires, then the current tokens are stored', async () => {
    mockKeycloak.tokenParsed = { exp: 4102444800 }
    await createKeycloakAuthService().init()

    mockKeycloak.onTokenExpired?.()

    expect(localStorage.getItem('onecx_kc_token')).toBe('access')
  })
})

describe('KeycloakAuthService lifecycle events', () => {
  it('given a Keycloak action update, when it is reported, then the current tokens are stored', async () => {
    await createKeycloakAuthService().init()

    mockKeycloak.onActionUpdate?.('success')

    expect(localStorage.getItem('onecx_kc_token')).toBe('access')
  })

  it('given Keycloak is ready, when it reports readiness, then the current tokens are stored', async () => {
    await createKeycloakAuthService().init()

    mockKeycloak.onReady?.(true)

    expect(localStorage.getItem('onecx_kc_refreshToken')).toBe('refresh')
  })
})

describe('KeycloakAuthService refresh error event', () => {
  it('given re-login on refresh errors is enabled, when the refresh fails, then login is requested', async () => {
    await createKeycloakAuthService({ [CONFIG_KEY.KEYCLOAK_ON_AUTH_REFRESH_ERROR_ENABLED]: 'true' }).init()
    mockKeycloak.login.mockClear()

    mockKeycloak.onAuthRefreshError?.()

    expect(mockKeycloak.login).toHaveBeenCalledTimes(1)
  })

  it('given re-login on refresh errors is disabled, when the refresh fails, then the stale state is stored without login', async () => {
    await createKeycloakAuthService().init()
    mockKeycloak.login.mockClear()
    localStorage.setItem('onecx_kc_token', 'stale')
    mockKeycloak.token = undefined

    mockKeycloak.onAuthRefreshError?.()

    expect(localStorage.getItem('onecx_kc_token')).toBeNull()
    expect(mockKeycloak.login).not.toHaveBeenCalled()
  })
})

describe('KeycloakAuthService re-initialization', () => {
  it('given the service was initialized twice, when the first instance reports an expired token, then that instance is refreshed', async () => {
    const service = createKeycloakAuthService({ [CONFIG_KEY.KEYCLOAK_ON_TOKEN_EXPIRED_ENABLED]: 'true' })
    await service.init()
    const firstInstance = mockKeycloak
    mockKeycloak = { ...firstInstance, updateToken: jest.fn().mockResolvedValue(true) }
    await service.init()

    firstInstance.onTokenExpired?.()
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(firstInstance.updateToken).toHaveBeenCalledTimes(1)
    expect(mockKeycloak.updateToken).not.toHaveBeenCalled()
  })
})

describe('KeycloakAuthService.updateTokenIfNeeded', () => {
  it('given an authenticated session, when the token is updated, then the configured minimum validity is used', async () => {
    mockKeycloak.authenticated = true
    mockKeycloak.tokenParsed = { exp: 4102444800 }
    const service = createKeycloakAuthService({ [CONFIG_KEY.KEYCLOAK_UPDATE_TOKEN_MIN_VALIDITY]: '30' })
    await service.init()

    const refreshed = await service.updateTokenIfNeeded()

    expect(mockKeycloak.updateToken).toHaveBeenCalledWith(30)
    expect(refreshed).toBe(true)
  })

  it('given an unauthenticated session, when the token is updated, then login is requested and no refresh is reported', async () => {
    mockKeycloak.authenticated = false
    const service = createKeycloakAuthService()
    await service.init()
    mockKeycloak.login.mockClear()

    const refreshed = await service.updateTokenIfNeeded()

    expect(mockKeycloak.login).toHaveBeenCalledTimes(1)
    expect(refreshed).toBe(false)
  })

  it('given Keycloak was never initialized, when the token is updated, then the update is rejected', async () => {
    const service = createKeycloakAuthService()

    await expect(service.updateTokenIfNeeded()).rejects.toBe('Keycloak not initialized!')
  })
})
