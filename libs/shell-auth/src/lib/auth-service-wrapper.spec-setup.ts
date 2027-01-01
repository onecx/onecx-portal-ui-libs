import { TestBed } from '@angular/core/testing'
import {
  AppStateServiceMock,
  ConfigurationServiceMock,
  provideAppStateServiceMock,
  provideConfigurationServiceMock,
} from '@onecx/angular-integration-interface/mocks'
import { CONFIG_KEY } from '@onecx/angular-integration-interface'
import type { AuthService } from './auth.service'
import { AuthServiceWrapper } from './auth-service-wrapper'
import { DisabledAuthService } from './auth_services/disabled-auth.service'
import { KeycloakAuthService } from './auth_services/keycloak-auth.service'

export async function setupWrapper(config: Partial<Record<CONFIG_KEY, string>> = {}) {
  TestBed.configureTestingModule({
    providers: [
      AuthServiceWrapper,
      KeycloakAuthService,
      DisabledAuthService,
      provideAppStateServiceMock(),
      provideConfigurationServiceMock(),
    ],
  })
  const configuration = TestBed.inject(ConfigurationServiceMock)
  await configuration.init(config)
  const keycloak = TestBed.inject(KeycloakAuthService)
  const disabled = TestBed.inject(DisabledAuthService)
  vi.spyOn(keycloak, 'init').mockResolvedValue(true)
  vi.spyOn(disabled, 'init').mockResolvedValue(true)
  const publishAuthenticated = vi.spyOn(TestBed.inject(AppStateServiceMock).isAuthenticated$, 'publish')
  return { wrapper: TestBed.inject(AuthServiceWrapper), keycloak, disabled, publishAuthenticated }
}

export function createAuthService(): AuthService {
  return {
    init: vi.fn<AuthService['init']>().mockResolvedValue(true),
    getHeaderValues: vi.fn<AuthService['getHeaderValues']>().mockReturnValue({ Authorization: 'Bearer custom' }),
    logout: vi.fn<AuthService['logout']>(),
    updateTokenIfNeeded: vi.fn<AuthService['updateTokenIfNeeded']>().mockResolvedValue(true),
  }
}

export function removeShellGlobals(): void {
  delete window.onecxAuth
  delete window.onecxAngularAuth
}
