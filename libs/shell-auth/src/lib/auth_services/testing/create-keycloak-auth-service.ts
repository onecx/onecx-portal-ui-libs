import { Injector } from '@angular/core'
import { CONFIG_KEY, ConfigurationService } from '@onecx/angular-integration-interface'
import { KeycloakAuthService } from '../keycloak-auth.service'

export function createKeycloakAuthService(properties: Partial<Record<CONFIG_KEY, string>> = {}): KeycloakAuthService {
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
