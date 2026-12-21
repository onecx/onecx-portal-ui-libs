import { buildKeycloakService, kc, resetKeycloakMocks } from './keycloak-auth.test-helpers'

describe('KeycloakAuthService.getHeaderValues', () => {
  beforeEach(() => {
    resetKeycloakMocks()
  })

  it('given no access token is available when getHeaderValues is called then the result has no Authorization entry', () => {
    const service = buildKeycloakService()

    expect(service.getHeaderValues()).toEqual({ 'apm-principal-token': '' })
  })

  it('given an access token abc is available when getHeaderValues is called then the result contains the Authorization header and the id token', async () => {
    const service = buildKeycloakService()
    await service.init()
    kc().token = 'abc'
    kc().idToken = 'id-abc'

    expect(service.getHeaderValues()).toEqual({ 'apm-principal-token': 'id-abc', Authorization: 'Bearer abc' })
  })

  it('given an empty access token and an id token when getHeaderValues is called then only the id token header is returned', async () => {
    const service = buildKeycloakService()
    await service.init()
    kc().token = ''
    kc().idToken = 'id-abc'

    expect(service.getHeaderValues()).toEqual({ 'apm-principal-token': 'id-abc' })
  })
})
