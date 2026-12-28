import { Injector } from '@angular/core'
import { CONFIG_KEY, ConfigurationService } from '@onecx/angular-integration-interface'
import { KeycloakAuthService } from './keycloak-auth.service'

jest.mock('keycloak-js', () => {
  throw new Error('keycloak-js unavailable')
})

describe('KeycloakAuthService library loading', () => {
  it('given keycloak-js cannot be loaded, when initializing, then initialization fails with a descriptive error', async () => {
    const properties: Partial<Record<CONFIG_KEY, string>> = {
      [CONFIG_KEY.KEYCLOAK_CLIENT_ID]: 'client',
      [CONFIG_KEY.KEYCLOAK_REALM]: 'realm',
    }
    const service = Injector.create({
      providers: [
        KeycloakAuthService,
        {
          provide: ConfigurationService,
          useValue: { getProperty: (key: CONFIG_KEY) => Promise.resolve(properties[key]) },
        },
      ],
    }).get(KeycloakAuthService)

    await expect(service.init()).rejects.toThrow(
      'Keycloak initialization failed! Could not load keycloak-js library which is required in the current environment.'
    )
  })
})
