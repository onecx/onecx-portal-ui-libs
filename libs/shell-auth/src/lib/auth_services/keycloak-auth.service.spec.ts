import { CONFIG_KEY } from '@onecx/angular-integration-interface'
import {
  buildKeycloakService,
  kc,
  KC_ID_TOKEN_LS,
  KC_REFRESH_TOKEN_LS,
  KC_TOKEN_LS,
  mockKeycloakState,
  resetKeycloakMocks,
} from '../../test-setup'
import * as loggerUtils from '../utils/logger.utils'

type ComponentLogger = ReturnType<typeof loggerUtils.createLogger>

const loggerErrorFn: jest.Mock = jest.fn()
const loggerWarnFn: jest.Mock = jest.fn()

/**
 * Resets the shared keycloak mock and puts a logger spy in place. The service builds its logger in a
 * field initializer, so the spy has to be in place before the service is created.
 */
function useMockLogger(): void {
  resetKeycloakMocks()
  document.head.innerHTML = '<base href="http://localhost/base">'
  loggerErrorFn.mockClear()
  loggerWarnFn.mockClear()
  const mockLogger = { debug: jest.fn(), info: jest.fn(), warn: loggerWarnFn, error: loggerErrorFn }
  jest.spyOn(loggerUtils, 'createLogger').mockReturnValue(mockLogger as unknown as ComponentLogger)
}

/** Creates the service under test and runs init() with the config the event tests assert on. */
async function initialized(properties: Partial<Record<CONFIG_KEY, string>> = {}) {
  const service = buildKeycloakService(properties)
  await service.init({ some: 'config' })
  return service
}

/** Persists the tokens of an initialized service by firing one of its keycloak callbacks. */
async function persistTokensVia(fire: () => void, parsed: { exp: number } | undefined): Promise<void> {
  await initialized()
  kc().token = 't'
  kc().tokenParsed = parsed
  fire()
}

/** Lets the micro tasks a keycloak callback started settle before the assertions run. */
async function fireAndSettle(fire: () => void): Promise<void> {
  fire()
  await new Promise((resolve) => setTimeout(resolve))
}

/** Fires onTokenExpired with proactive refresh enabled and lets the updateToken call settle. */
async function refreshProactively(parsed: { exp: number } | undefined, refreshFailure?: Error): Promise<void> {
  await initialized({ [CONFIG_KEY.KEYCLOAK_ON_TOKEN_EXPIRED_ENABLED]: 'true' })
  kc().tokenParsed = parsed
  if (refreshFailure) kc().updateToken.mockRejectedValue(refreshFailure)
  await fireAndSettle(() => kc().onTokenExpired?.())
}

const EXPIRY_CASES: [string, { exp: number } | undefined][] = [
  ['with', { exp: 4102444800 }],
  ['without', undefined],
]

describe('KeycloakAuthService init from config', () => {
  beforeEach(useMockLogger)
  afterEach(() => jest.restoreAllMocks())

  it('given no stored tokens and a complete config, when init() runs, then keycloak is created from the config and init resolves true', async () => {
    const service = buildKeycloakService({ [CONFIG_KEY.KEYCLOAK_TIME_SKEW]: '5' })
    await expect(service.init({ extra: 1 })).resolves.toBe(true)
    expect(mockKeycloakState.constructorArgs[0]).toEqual({
      url: 'https://kc.invalid',
      clientId: 'client',
      realm: 'realm',
      extra: 1,
    })
    expect(kc().init).toHaveBeenCalledWith(
      expect.objectContaining({ onLoad: 'check-sso', timeSkew: 5, silentCheckSsoRedirectUri: undefined })
    )
  })

  it('given the url is missing from the config, when init() runs, then keycloak is created from the assets file', async () => {
    const service = buildKeycloakService({ [CONFIG_KEY.KEYCLOAK_URL]: '' })
    await service.init()
    expect(mockKeycloakState.constructorArgs[0]).toBe('./assets/keycloak.json')
  })

  it('given silent sso is enabled, when init() runs, then the silent check url is passed to keycloak', async () => {
    const service = buildKeycloakService({ [CONFIG_KEY.KEYCLOAK_ENABLE_SILENT_SSO]: 'true' })
    await service.init()
    expect(kc().init).toHaveBeenCalledWith(
      expect.objectContaining({ silentCheckSsoRedirectUri: 'http://localhost/base/assets/silent-check-sso.html' })
    )
  })

  it('given the document base is "/", when silent sso is enabled, then the url is built without a base', async () => {
    jest.spyOn(document.getElementsByTagName('base')[0], 'href', 'get').mockReturnValue('/')
    const service = buildKeycloakService({ [CONFIG_KEY.KEYCLOAK_ENABLE_SILENT_SSO]: 'true' })
    await service.init()
    expect(kc().init).toHaveBeenCalledWith(
      expect.objectContaining({ silentCheckSsoRedirectUri: '/assets/silent-check-sso.html' })
    )
  })
})

describe('KeycloakAuthService init failures', () => {
  beforeEach(useMockLogger)
  afterEach(() => jest.restoreAllMocks())

  it('given the clientId is missing, when init() runs, then it rejects', async () => {
    const service = buildKeycloakService({ [CONFIG_KEY.KEYCLOAK_CLIENT_ID]: '' })
    await expect(service.init()).rejects.toThrow('Invalid KC config, missing clientId')
  })

  it('given the realm is missing, when init() runs, then it rejects', async () => {
    const service = buildKeycloakService({ [CONFIG_KEY.KEYCLOAK_REALM]: '' })
    await expect(service.init()).rejects.toThrow('Invalid KC config, missing realm')
  })

  it('given keycloak cannot be instantiated, when init() runs, then it rejects with an initialization error', async () => {
    mockKeycloakState.constructorError = new Error('boom')
    const service = buildKeycloakService()
    await expect(service.init()).rejects.toThrow('Could not load keycloak-js library')
  })
})

describe('KeycloakAuthService init login fallback', () => {
  beforeEach(useMockLogger)
  afterEach(() => jest.restoreAllMocks())

  it('given keycloak.init resolves false, when init() runs, then a login is triggered and init resolves true', async () => {
    mockKeycloakState.init = () => Promise.resolve(false)
    const service = buildKeycloakService()
    await expect(service.init()).resolves.toBe(true)
    expect(kc().login).toHaveBeenCalledTimes(1)
  })

  it('given keycloak.init rejects, when init() runs, then a login is triggered', async () => {
    mockKeycloakState.init = () => Promise.reject(new Error('init failed'))
    const service = buildKeycloakService()
    await service.init()
    expect(kc().login).toHaveBeenCalled()
  })

  it('given keycloak.init and the login redirect both fail, when init() runs, then it rejects', async () => {
    mockKeycloakState.init = () => Promise.reject(new Error('init failed'))
    const service = buildKeycloakService()
    const failingLogin = new Error('login failed')
    mockKeycloakState.login = () => Promise.reject(failingLogin)
    await expect(service.init()).rejects.toBe(failingLogin)
  })
})

describe('KeycloakAuthService events persisting tokens', () => {
  beforeEach(useMockLogger)
  afterEach(() => jest.restoreAllMocks())

  it('given onAuthError fires, then the keycloak tokens are persisted to local storage', async () => {
    await initialized()
    kc().token = 't'
    kc().idToken = 'i'
    kc().refreshToken = 'r'
    kc().onAuthError?.({ error: 'x' })
    expect(localStorage.getItem(KC_TOKEN_LS)).toBe('t')
    expect(localStorage.getItem(KC_ID_TOKEN_LS)).toBe('i')
    expect(localStorage.getItem(KC_REFRESH_TOKEN_LS)).toBe('r')
  })

  it('given keycloak has no tokens, when an event persists them, then the stored entries are removed', async () => {
    await initialized()
    localStorage.setItem(KC_TOKEN_LS, 'old')
    localStorage.setItem(KC_ID_TOKEN_LS, 'old')
    localStorage.setItem(KC_REFRESH_TOKEN_LS, 'old')
    kc().onActionUpdate?.('success')
    expect(localStorage.getItem(KC_TOKEN_LS)).toBeNull()
    expect(localStorage.getItem(KC_ID_TOKEN_LS)).toBeNull()
    expect(localStorage.getItem(KC_REFRESH_TOKEN_LS)).toBeNull()
  })

  it('given onReady fires, then the tokens are persisted', async () => {
    await initialized()
    kc().token = 't'
    kc().onReady?.(true)
    expect(localStorage.getItem(KC_TOKEN_LS)).toBe('t')
  })

  it.each(EXPIRY_CASES)(
    'given onAuthRefreshSuccess fires %s a token expiry, then the tokens are persisted',
    async (_n, p) => {
      await persistTokensVia(() => kc().onAuthRefreshSuccess?.(), p)
      expect(localStorage.getItem(KC_TOKEN_LS)).toBe('t')
    }
  )

  it.each(EXPIRY_CASES)('given onAuthSuccess fires %s a token expiry, then the tokens are persisted', async (_n, p) => {
    await persistTokensVia(() => kc().onAuthSuccess?.(), p)
    expect(localStorage.getItem(KC_TOKEN_LS)).toBe('t')
  })
})

describe('KeycloakAuthService logout events', () => {
  beforeEach(useMockLogger)
  afterEach(() => jest.restoreAllMocks())

  it('given onAuthLogout fires, then stored tokens are cleared and a login is triggered', async () => {
    await initialized()
    localStorage.setItem(KC_TOKEN_LS, 'old')
    kc().onAuthLogout?.()
    expect(localStorage.getItem(KC_TOKEN_LS)).toBeNull()
    expect(kc().login).toHaveBeenCalledWith({ some: 'config' })
  })

  it('given the login started by onAuthLogout fails, then the failure is swallowed and logged', async () => {
    await initialized()
    const failingLogin = new Error('login failed')
    mockKeycloakState.login = () => Promise.reject(failingLogin)
    expect(() => kc().onAuthLogout?.()).not.toThrow()
    await fireAndSettle(() => undefined)
    expect(kc().login).toHaveBeenCalledWith({ some: 'config' })
    expect(loggerErrorFn).toHaveBeenCalledWith('[KC event] login redirect failed', { err: failingLogin })
  })
})

describe('KeycloakAuthService refresh error events', () => {
  beforeEach(useMockLogger)
  afterEach(() => jest.restoreAllMocks())

  it('given onAuthRefreshError fires and the re-login is enabled, then a login is triggered', async () => {
    await initialized({ [CONFIG_KEY.KEYCLOAK_ON_AUTH_REFRESH_ERROR_ENABLED]: 'true' })
    kc().onAuthRefreshError?.()
    expect(kc().login).toHaveBeenCalledWith({ some: 'config' })
  })

  it('given onAuthRefreshError fires and the re-login is disabled, then no login is triggered', async () => {
    await initialized()
    kc().onAuthRefreshError?.()
    expect(kc().login).not.toHaveBeenCalled()
  })
})

describe('KeycloakAuthService token expiry events', () => {
  beforeEach(useMockLogger)
  afterEach(() => jest.restoreAllMocks())

  it.each(EXPIRY_CASES)(
    'given onTokenExpired fires %s an expiry and proactive refresh is enabled, then updateToken is called',
    async (_n, p) => {
      await refreshProactively(p)
      expect(kc().updateToken).toHaveBeenCalledTimes(1)
    }
  )

  it('given proactive refresh is enabled and updateToken fails, then onTokenExpired does not throw', async () => {
    const failingRefresh = new Error('refresh failed')
    await refreshProactively(undefined, failingRefresh)
    expect(kc().updateToken).toHaveBeenCalledTimes(1)
    expect(loggerWarnFn).toHaveBeenCalledWith(expect.stringContaining('onTokenExpired - updateToken() failed'), {
      err: failingRefresh,
    })
  })

  it('given onTokenExpired fires and proactive refresh is disabled, then updateToken is not called', async () => {
    await initialized()
    await fireAndSettle(() => kc().onTokenExpired?.())
    expect(kc().updateToken).not.toHaveBeenCalled()
  })
})

describe('KeycloakAuthService token accessors', () => {
  beforeEach(useMockLogger)
  afterEach(() => jest.restoreAllMocks())

  it('given keycloak is not initialized, then the tokens are null and logout does nothing', () => {
    const service = buildKeycloakService()
    expect(service.getIdToken()).toBeNull()
    expect(service.getAccessToken()).toBeNull()
    expect(() => service.logout()).not.toThrow()
  })

  it('given keycloak is initialized, then the tokens are returned and logout is delegated', async () => {
    const service = buildKeycloakService()
    await service.init()
    kc().token = 'access'
    kc().idToken = 'id'
    expect(service.getAccessToken()).toBe('access')
    expect(service.getIdToken()).toBe('id')
    expect(service.getHeaderValues()).toEqual({ 'apm-principal-token': 'id', Authorization: 'Bearer access' })
    service.logout()
    expect(kc().logout).toHaveBeenCalled()
  })

  it('given no id token, then the apm principal header is empty', () => {
    expect(buildKeycloakService().getHeaderValues()['apm-principal-token']).toBe('')
  })

  it('then the provider metadata is static', () => {
    const service = buildKeycloakService()
    expect(service.getAuthProviderName()).toBe('keycloak-auth')
    expect(service.hasRole('any')).toBe(false)
    expect(service.getUserRoles()).toEqual([])
  })
})

describe('KeycloakAuthService updateTokenIfNeeded', () => {
  beforeEach(useMockLogger)
  afterEach(() => jest.restoreAllMocks())

  it('given keycloak is not initialized, then it rejects', async () => {
    await expect(buildKeycloakService().updateTokenIfNeeded()).rejects.toBe('Keycloak not initialized!')
  })

  it('given the user is not authenticated, then a login is triggered and false is returned', async () => {
    const service = buildKeycloakService()
    await service.init()
    kc().authenticated = false
    await expect(service.updateTokenIfNeeded()).resolves.toBe(false)
    expect(kc().login).toHaveBeenCalled()
  })

  it.each(EXPIRY_CASES)(
    'given the user is authenticated %s an expiry, then the token is refreshed with the configured min validity',
    async (_n, p) => {
      const service = buildKeycloakService({ [CONFIG_KEY.KEYCLOAK_UPDATE_TOKEN_MIN_VALIDITY]: '30' })
      await service.init()
      kc().authenticated = true
      kc().tokenParsed = p
      await expect(service.updateTokenIfNeeded()).resolves.toBe(true)
      expect(kc().updateToken).toHaveBeenCalledWith(30)
    }
  )
})

describe('KeycloakAuthService getConfigValueNumberOrUndefined', () => {
  beforeEach(useMockLogger)
  afterEach(() => jest.restoreAllMocks())

  it('given a numeric, a missing and a non numeric value, then the number or undefined is returned', async () => {
    const service = buildKeycloakService({
      [CONFIG_KEY.KEYCLOAK_TIME_SKEW]: '12',
      [CONFIG_KEY.KEYCLOAK_UPDATE_TOKEN_MIN_VALIDITY]: 'abc',
    })
    await expect(service.getConfigValueNumberOrUndefined(CONFIG_KEY.KEYCLOAK_TIME_SKEW)).resolves.toBe(12)
    await expect(
      service.getConfigValueNumberOrUndefined(CONFIG_KEY.KEYCLOAK_UPDATE_TOKEN_MIN_VALIDITY)
    ).resolves.toBeUndefined()
    await expect(service.getConfigValueNumberOrUndefined(CONFIG_KEY.KEYCLOAK_ENABLE_SILENT_SSO)).resolves.toBe(
      undefined
    )
  })
})
