import { Injector } from '@angular/core'
import { CONFIG_KEY, ConfigurationService } from '@onecx/angular-integration-interface'
import { KeycloakAuthService } from './keycloak-auth.service'

type MockKc = {
  token?: string
  idToken?: string
  refreshToken?: string
  authenticated?: boolean
  tokenParsed?: { exp?: number }
  init: jest.Mock
  login: jest.Mock
  logout: jest.Mock
  updateToken: jest.Mock
  onAuthError: (e: unknown) => void
  onAuthLogout: () => void
  onAuthRefreshSuccess: () => void
  onAuthRefreshError: () => void
  onAuthSuccess: () => void
  onTokenExpired: () => void
  onActionUpdate: (s: unknown) => void
  onReady: (a: boolean) => void
}

type MockKcClass = { nextInit?: jest.Mock; nextLogin?: jest.Mock; constructorError?: Error }

jest.mock('keycloak-js', () => {
  class MockKeycloak {
    static nextInit?: jest.Mock
    static nextLogin?: jest.Mock
    static constructorError?: Error
    constructor() {
      if (MockKeycloak.constructorError) throw MockKeycloak.constructorError
    }
    init = MockKeycloak.nextInit ?? jest.fn().mockResolvedValue(true)
    login = MockKeycloak.nextLogin ?? jest.fn().mockResolvedValue(undefined)
    logout = jest.fn()
    updateToken = jest.fn().mockResolvedValue(true)
  }
  return { __esModule: true, default: MockKeycloak }
})

const TOKEN = 'onecx_kc_token'
const ID_TOKEN = 'onecx_kc_idToken'
const REFRESH = 'onecx_kc_refreshToken'

function jwt(exp: number): string {
  return `h.${btoa(JSON.stringify({ exp }))}.s`
}

function mockClass(): MockKcClass {
  return jest.requireMock<{ default: MockKcClass }>('keycloak-js').default
}

function setup(props: Record<string, string> = {}) {
  const values: Record<string, string> = {
    [CONFIG_KEY.KEYCLOAK_REALM]: 'onecx',
    [CONFIG_KEY.KEYCLOAK_CLIENT_ID]: 'onecx-portal',
    [CONFIG_KEY.KEYCLOAK_URL]: 'https://keycloak.local',
    ...props,
  }
  const injector = Injector.create({
    providers: [{ provide: ConfigurationService, useValue: { getProperty: jest.fn() } }, KeycloakAuthService],
  })
  jest.spyOn(injector.get(ConfigurationService), 'getProperty').mockImplementation(async (key) => values[key])
  const service = injector.get(KeycloakAuthService)
  const kc = () => (service as unknown as { keycloak: MockKc }).keycloak
  return { service, kc }
}

describe('KeycloakAuthService', () => {
  beforeEach(() => {
    localStorage.clear()
    mockClass().nextInit = undefined
    mockClass().nextLogin = undefined
    mockClass().constructorError = undefined
  })

  describe('stored tokens on init', () => {
    it('given an expired refresh token, when init runs, then stored tokens are cleared and not passed on', async () => {
      localStorage.setItem(TOKEN, 't')
      localStorage.setItem(ID_TOKEN, 'i')
      localStorage.setItem(REFRESH, jwt(1))
      const { service, kc } = setup()
      await service.init()
      expect(localStorage.getItem(TOKEN)).toBeNull()
      expect(localStorage.getItem(ID_TOKEN)).toBeNull()
      expect(localStorage.getItem(REFRESH)).toBeNull()
      expect(kc().init.mock.calls[0][0]).toEqual(
        expect.objectContaining({ token: undefined, idToken: undefined, refreshToken: undefined })
      )
    })

    it('given a valid refresh token, when init runs, then stored tokens are reused', async () => {
      const refresh = jwt(Math.floor(Date.now() / 1000) + 3600)
      localStorage.setItem(TOKEN, 't')
      localStorage.setItem(ID_TOKEN, 'i')
      localStorage.setItem(REFRESH, refresh)
      const { service, kc } = setup()
      await service.init()
      expect(kc().init.mock.calls[0][0]).toEqual(
        expect.objectContaining({ token: 't', idToken: 'i', refreshToken: refresh })
      )
    })
  })

  describe('init login flow', () => {
    it('given init resolves false, when init runs, then login is triggered', async () => {
      mockClass().nextInit = jest.fn().mockResolvedValue(false)
      const { service, kc } = setup()
      await expect(service.init()).resolves.toBe(true)
      expect(kc().login).toHaveBeenCalledTimes(1)
    })

    it('given init rejects, when init runs, then login is forced', async () => {
      mockClass().nextInit = jest.fn().mockRejectedValue(new Error('boom'))
      const { service, kc } = setup()
      await expect(service.init()).resolves.toBe(true)
      expect(kc().login).toHaveBeenCalled()
    })

    it('given init and login fail, when init runs, then the login error is rethrown', async () => {
      const failure = new Error('login failed')
      mockClass().nextInit = jest.fn().mockRejectedValue(new Error('init failed'))
      mockClass().nextLogin = jest.fn().mockRejectedValue(failure)
      const { service } = setup()
      await expect(service.init()).rejects.toBe(failure)
    })

    it('given keycloak cannot be created, when init runs, then it rejects with a descriptive error', async () => {
      mockClass().constructorError = new Error('cannot load')
      const { service } = setup()
      await expect(service.init()).rejects.toThrow('Could not load keycloak-js library')
    })

    it('given missing client id, when init runs, then it rejects', async () => {
      const { service } = setup({ [CONFIG_KEY.KEYCLOAK_CLIENT_ID]: '' })
      await expect(service.init()).rejects.toThrow('missing clientId')
    })
  })

  describe('keycloak events', () => {
    async function initialized(props: Record<string, string> = {}) {
      const ctx = setup(props)
      await ctx.service.init({ extra: 'cfg' })
      return ctx
    }

    it('given tokens on keycloak, when events fire, then tokens are persisted to localStorage', async () => {
      const { kc } = await initialized()
      kc().token = 'tok'
      kc().idToken = 'idt'
      kc().refreshToken = 'ref'
      expect(() => {
        kc().onAuthRefreshSuccess()
        kc().onAuthSuccess()
      }).not.toThrow()
      kc().tokenParsed = { exp: 2000000000 }
      kc().onAuthError({})
      expect(localStorage.getItem(TOKEN)).toBe('tok')
      expect(localStorage.getItem(ID_TOKEN)).toBe('idt')
      expect(localStorage.getItem(REFRESH)).toBe('ref')
      expect(() => {
        kc().onAuthRefreshSuccess()
        kc().onAuthSuccess()
        kc().onActionUpdate('state')
        kc().onReady(true)
      }).not.toThrow()
    })

    it('given no tokens on keycloak, when an event fires, then stored tokens are removed', async () => {
      const { kc } = await initialized()
      localStorage.setItem(TOKEN, 'x')
      localStorage.setItem(ID_TOKEN, 'x')
      localStorage.setItem(REFRESH, 'x')
      kc().onAuthSuccess()
      expect(localStorage.getItem(TOKEN)).toBeNull()
      expect(localStorage.getItem(ID_TOKEN)).toBeNull()
      expect(localStorage.getItem(REFRESH)).toBeNull()
    })

    it('given an SSO logout, when onAuthLogout fires, then storage is cleared and login is started with the config', async () => {
      const { kc } = await initialized()
      localStorage.setItem(TOKEN, 'x')
      kc().onAuthLogout()
      expect(localStorage.getItem(TOKEN)).toBeNull()
      expect(kc().login).toHaveBeenCalledWith({ extra: 'cfg' })
    })

    it('given re-login on refresh error enabled, when onAuthRefreshError fires, then login is started', async () => {
      const { kc } = await initialized({ [CONFIG_KEY.KEYCLOAK_ON_AUTH_REFRESH_ERROR_ENABLED]: 'true' })
      kc().onAuthRefreshError()
      expect(kc().login).toHaveBeenCalled()
    })

    it('given re-login on refresh error disabled, when onAuthRefreshError fires, then no login is started', async () => {
      const { kc } = await initialized()
      kc().onAuthRefreshError()
      expect(kc().login).not.toHaveBeenCalled()
    })

    it('given proactive refresh enabled, when onTokenExpired fires, then updateToken is called', async () => {
      const { kc } = await initialized({ [CONFIG_KEY.KEYCLOAK_ON_TOKEN_EXPIRED_ENABLED]: 'true' })
      kc().tokenParsed = { exp: 2000000000 }
      kc().onTokenExpired()
      await new Promise((r) => setTimeout(r))
      expect(kc().updateToken).toHaveBeenCalled()
    })

    it('given proactive refresh disabled, when onTokenExpired fires, then updateToken is not called', async () => {
      const { kc } = await initialized()
      kc().onTokenExpired()
      await new Promise((r) => setTimeout(r))
      expect(kc().updateToken).not.toHaveBeenCalled()
    })
  })

  describe('token access and refresh', () => {
    it('given an initialized service, when tokens are read, then they come from keycloak', async () => {
      const { service, kc } = setup()
      await service.init()
      kc().token = 'tok'
      kc().idToken = 'idt'
      expect(service.getAccessToken()).toBe('tok')
      expect(service.getIdToken()).toBe('idt')
      expect(service.getHeaderValues()).toEqual({ 'apm-principal-token': 'idt', Authorization: 'Bearer tok' })
      service.logout()
      expect(kc().logout).toHaveBeenCalled()
    })

    it('given an uninitialized service, when tokens are read, then they are null and the header id token is empty', () => {
      const { service } = setup()
      expect(service.getIdToken()).toBeNull()
      expect(service.getAccessToken()).toBeNull()
      expect(service.getHeaderValues()['apm-principal-token']).toBe('')
      expect(service.getAuthProviderName()).toBe('keycloak-auth')
      expect(service.hasRole('a')).toBe(false)
      expect(service.getUserRoles()).toEqual([])
    })

    it('given not authenticated, when updateTokenIfNeeded runs, then login is started and false returned', async () => {
      const { service, kc } = setup()
      await service.init()
      kc().authenticated = false
      await expect(service.updateTokenIfNeeded()).resolves.toBe(false)
      expect(kc().login).toHaveBeenCalled()
    })

    it('given not initialized, when updateTokenIfNeeded runs, then it rejects', async () => {
      const { service } = setup()
      await expect(service.updateTokenIfNeeded()).rejects.toBe('Keycloak not initialized!')
    })

    it('given authenticated, when updateTokenIfNeeded runs, then updateToken gets the configured min validity', async () => {
      const { service, kc } = setup({ [CONFIG_KEY.KEYCLOAK_UPDATE_TOKEN_MIN_VALIDITY]: '30' })
      await service.init()
      kc().authenticated = true
      kc().tokenParsed = { exp: 2000000000 }
      await expect(service.updateTokenIfNeeded()).resolves.toBe(true)
      expect(kc().updateToken).toHaveBeenCalledWith(30)
    })

    it('given authenticated without expiry info, when updateTokenIfNeeded runs, then it still refreshes', async () => {
      const { service, kc } = setup()
      await service.init()
      kc().authenticated = true
      await expect(service.updateTokenIfNeeded()).resolves.toBe(true)
      expect(kc().updateToken).toHaveBeenCalledWith(undefined)
    })

    it('given a non-numeric min validity, when read, then undefined is returned', async () => {
      const { service } = setup({ [CONFIG_KEY.KEYCLOAK_UPDATE_TOKEN_MIN_VALIDITY]: 'abc' })
      await expect(
        service.getConfigValueNumberOrUndefined(CONFIG_KEY.KEYCLOAK_UPDATE_TOKEN_MIN_VALIDITY)
      ).resolves.toBeUndefined()
    })
  })
})
