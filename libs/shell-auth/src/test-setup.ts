import { Injector } from '@angular/core'
import { setupZoneTestEnv } from 'jest-preset-angular/setup-env/zone'
import { CONFIG_KEY, ConfigurationService } from '@onecx/angular-integration-interface'
import { KeycloakAuthService } from './lib/auth_services/keycloak-auth.service'

setupZoneTestEnv({
  errorOnUnknownElements: true,
  errorOnUnknownProperties: true,
})

/**
 * The `keycloak-js` mock is registered here, in the shared setup file, so that every spec of this
 * library drives the same fake. Its state is exposed through the members below.
 */
export type MockKeycloak = {
  init: jest.Mock
  login: jest.Mock
  logout: jest.Mock
  updateToken: jest.Mock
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

export const mockKeycloakInstances: MockKeycloak[] = []
export const mockKeycloakState = {
  constructorError: undefined as Error | undefined,
  constructorArgs: [] as unknown[],
  init: (): Promise<boolean> => Promise.resolve(true),
  login: (): Promise<void> => Promise.resolve(),
}

jest.mock('keycloak-js', () => {
  class Keycloak {
    init = jest.fn(() => mockKeycloakState.init())
    login = jest.fn(() => mockKeycloakState.login())
    logout = jest.fn()
    updateToken = jest.fn().mockResolvedValue(true)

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
  mockKeycloakState.init = () => Promise.resolve(true)
  mockKeycloakState.login = async () => undefined
  localStorage.clear()
}

/** Builds the {@link KeycloakAuthService} under test with a stubbed configuration service. */
export function buildKeycloakService(properties: Partial<Record<CONFIG_KEY, string>> = {}): KeycloakAuthService {
  const config = { ...KEYCLOAK_CONFIG_DEFAULTS, ...properties }
  const configService = {
    getProperty: jest.fn(async (key: CONFIG_KEY) => {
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
