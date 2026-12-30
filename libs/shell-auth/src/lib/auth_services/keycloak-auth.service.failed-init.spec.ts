import type { Mock } from 'vitest'
import { Injector } from '@angular/core'
import { CONFIG_KEY, ConfigurationService } from '@onecx/angular-integration-interface'
import Keycloak from 'keycloak-js'
import { KeycloakAuthService } from './keycloak-auth.service'
import * as keycloakMock from 'keycloak-js'

const init = vi.fn()
const login = vi.fn()
const updateToken = vi.fn()

vi.mock('keycloak-js', () => ({
  __esModule: true,
  default: vi.fn(function () {
    return { init, login, updateToken }
  }),
}))

const keycloakCtor = keycloakMock.default as unknown as Mock

const createFixture = (config?: Record<string, unknown>) => {
  keycloakCtor.mockImplementation(function () {
    return { init, login, updateToken } as unknown as Keycloak
  })
  const configServiceStub = {
    getProperty: vi.fn(async (key: CONFIG_KEY): Promise<string | undefined> => {
      if (key === CONFIG_KEY.KEYCLOAK_CLIENT_ID) return 'client-id'
      if (key === CONFIG_KEY.KEYCLOAK_REALM) return 'realm'
      if (key === CONFIG_KEY.KEYCLOAK_URL) return 'https://keycloak.example.com'
      return undefined
    }),
  }
  const service = Injector.create({
    providers: [KeycloakAuthService, { provide: ConfigurationService, useValue: configServiceStub }],
  }).get(KeycloakAuthService)
  return { service, config }
}

beforeEach(() => {
  vi.clearAllMocks()
  init.mockReset()
  login.mockReset()
  updateToken.mockReset()
  localStorage.clear()
})

describe('KeycloakAuthService.init, given keycloak init rejects', () => {
  it('when init runs, then login is called exactly once and init resolves true', async () => {
    const { service } = createFixture()
    init.mockRejectedValue(new Error('init failed'))
    login.mockResolvedValue(undefined)

    const result = await service.init()

    expect(login).toHaveBeenCalledTimes(1)
    expect(login).toHaveBeenCalledWith(undefined)
    expect(result).toBe(true)
  })
})

describe('KeycloakAuthService.init, given keycloak init resolves false', () => {
  it('when init runs, then login is called exactly once and init resolves true', async () => {
    const { service } = createFixture()
    init.mockResolvedValue(false)
    login.mockResolvedValue(undefined)

    const result = await service.init()

    expect(login).toHaveBeenCalledTimes(1)
    expect(login).toHaveBeenCalledWith(undefined)
    expect(result).toBe(true)
  })
})

describe('KeycloakAuthService.init, given keycloak init resolves true', () => {
  it('when init runs, then login is not called and init resolves true', async () => {
    const { service } = createFixture()
    init.mockResolvedValue(true)

    const result = await service.init()

    expect(login).not.toHaveBeenCalled()
    expect(result).toBe(true)
  })
})

describe('KeycloakAuthService.init, given keycloak init rejects and login rejects', () => {
  it('when init runs, then init rejects with the login error', async () => {
    const { service } = createFixture()
    const loginError = new Error('login failed')
    init.mockRejectedValue(new Error('init failed'))
    login.mockRejectedValue(loginError)

    const promise = service.init()

    await expect(promise).rejects.toBe(loginError)
  })
})

describe('KeycloakAuthService.init, given a login config is passed', () => {
  it('when init rejects, then login receives the config given to init', async () => {
    const loginConfig = { prompt: 'none' }
    const { service } = createFixture(loginConfig)
    init.mockRejectedValue(new Error('init failed'))
    login.mockResolvedValue(undefined)

    const result = await service.init(loginConfig)

    expect(login).toHaveBeenCalledTimes(1)
    expect(login).toHaveBeenCalledWith(loginConfig)
    expect(result).toBe(true)
  })
})

describe('KeycloakAuthService.init options', () => {
  it('given no silent sso config, when init runs, then options carry the stored tokens and time skew', async () => {
    const { service } = createFixture()
    init.mockResolvedValue(true)

    await service.init()

    expect(init.mock.calls[0][0]).toEqual(
      expect.objectContaining({
        onLoad: 'check-sso',
        checkLoginIframe: false,
        silentCheckSsoRedirectUri: undefined,
        idToken: undefined,
        refreshToken: undefined,
        token: undefined,
        timeSkew: undefined,
      })
    )
  })

  it('given a stored refresh token is valid, when init runs, then options reuse the stored tokens', async () => {
    const now = Date.now()
    const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
    const refreshToken = `${encode({ alg: 'none' })}.${encode({ exp: Math.floor(now / 1000) + 3600 })}.`
    localStorage.setItem('onecx_kc_token', 'access-token')
    localStorage.setItem('onecx_kc_idToken', 'id-token')
    localStorage.setItem('onecx_kc_refreshToken', refreshToken)
    const { service } = createFixture()
    init.mockResolvedValue(true)

    await service.init()

    expect(init.mock.calls[0][0]).toEqual(
      expect.objectContaining({
        token: 'access-token',
        idToken: 'id-token',
        refreshToken,
      })
    )
  })
})
