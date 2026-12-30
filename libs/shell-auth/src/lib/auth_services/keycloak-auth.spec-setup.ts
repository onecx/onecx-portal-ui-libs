import type { Mock } from 'vitest'
import { Injector } from '@angular/core'
import { CONFIG_KEY, ConfigurationService } from '@onecx/angular-integration-interface'
import { KeycloakAuthService } from './keycloak-auth.service'

/**
 * The `keycloak-js` mock is registered when a spec imports this module, so that the specs using these helpers drive the same
 * fake. Its state is exposed through the members below.
 */
export type MockKeycloak = {
  init: Mock
  login: Mock
  logout: Mock
  updateToken: Mock
  token?: string
  idToken?: string
  refreshToken?: string
  authenticated?: boolean
  tokenParsed?: { exp?: number }
  onAuthError?: (errorData: unknown) => void
  onAuthLogout?: () => void
  onAuthRefreshSuccess?: () => void
  onAuthRefreshError?: () => void
  onAuthSuccess?: () => void
  onTokenExpired?: () => void
  onActionUpdate?: (state: 'success' | 'cancelled' | 'error') => void
  onReady?: (authenticated: boolean | undefined) => void
}

const defaultInit = (): Promise<boolean> => Promise.resolve(true)
const defaultLogin = (): Promise<void> => Promise.resolve()

export const mockKeycloakInstances: MockKeycloak[] = []
export const mockKeycloakState = {
  constructorError: undefined as Error | undefined,
  constructorArgs: [] as unknown[],
  init: defaultInit,
  login: defaultLogin,
}

vi.mock('keycloak-js', () => {
  class Keycloak {
    init = vi.fn(() => mockKeycloakState.init())
    login = vi.fn(() => mockKeycloakState.login())
    logout = vi.fn()
    updateToken = vi.fn().mockResolvedValue(true)

    constructor(...args: unknown[]) {
      if (mockKeycloakState.constructorError) throw mockKeycloakState.constructorError
      mockKeycloakState.constructorArgs = args
      mockKeycloakInstances.push(this as unknown as MockKeycloak)
    }
  }
  return { __esModule: true, default: Keycloak }
})

/** The configuration every spec starts from; a spec overrides only the keys it cares about. */
export const KEYCLOAK_CONFIG_DEFAULTS: Partial<Record<CONFIG_KEY, string>> = {
  [CONFIG_KEY.KEYCLOAK_CLIENT_ID]: 'client',
  [CONFIG_KEY.KEYCLOAK_REALM]: 'realm',
  [CONFIG_KEY.KEYCLOAK_URL]: 'https://kc.invalid',
}

export const KC_TOKEN_LS = 'onecx_kc_token'
export const KC_ID_TOKEN_LS = 'onecx_kc_idToken'
export const KC_REFRESH_TOKEN_LS = 'onecx_kc_refreshToken'

/** Brings the shared mock and the local storage back to a clean slate between tests. */
export function resetKeycloakMocks(): void {
  mockKeycloakInstances.length = 0
  mockKeycloakState.constructorError = undefined
  mockKeycloakState.constructorArgs = []
  mockKeycloakState.init = defaultInit
  mockKeycloakState.login = defaultLogin
  localStorage.clear()
}

/** Builds the {@link KeycloakAuthService} under test with a stubbed configuration service. */
export function buildKeycloakService(properties: Partial<Record<CONFIG_KEY, string>> = {}): KeycloakAuthService {
  const config = { ...KEYCLOAK_CONFIG_DEFAULTS, ...properties }
  const configService = {
    getProperty: vi.fn(async (key: CONFIG_KEY) => {
      // the service awaits every lookup; the stub resolves on the next microtask like the real one
      const value = config[key]
      await Promise.resolve()
      return value
    }),
  }
  return Injector.create([
    { provide: ConfigurationService, useValue: configService },
    { provide: KeycloakAuthService, useClass: KeycloakAuthService },
  ]).get(KeycloakAuthService)
}

/** The keycloak instance the service created during the test. */
export function kc(): MockKeycloak {
  return mockKeycloakInstances[0]
}
