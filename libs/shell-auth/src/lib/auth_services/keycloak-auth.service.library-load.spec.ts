import { createKeycloakAuthService } from './keycloak-auth.service-factory.test-helpers'

jest.mock('keycloak-js', () => {
  throw new Error('keycloak-js unavailable')
})

describe('KeycloakAuthService library loading', () => {
  it('given keycloak-js cannot be loaded, when initializing, then initialization fails with a descriptive error', async () => {
    await expect(createKeycloakAuthService().init()).rejects.toThrow(
      'Keycloak initialization failed! Could not load keycloak-js library which is required in the current environment.'
    )
  })
})
