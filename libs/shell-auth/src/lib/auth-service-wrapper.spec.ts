import { setupWrapper, removeShellGlobals } from './auth-service-wrapper.spec-setup'

describe('AuthServiceWrapper', () => {
  beforeEach(removeShellGlobals)

  afterEach(() => {
    vi.restoreAllMocks()
    removeShellGlobals()
  })

  it('given no auth service configured, when initialized, then Keycloak is initialized', async () => {
    const { wrapper, keycloak } = await setupWrapper()

    await wrapper.init()

    expect(keycloak.init).toHaveBeenCalled()
  })

  it('given keycloak configured, when initialized, then Keycloak is initialized', async () => {
    const { wrapper, keycloak } = await setupWrapper({ AUTH_SERVICE: 'keycloak' })

    await wrapper.init()

    expect(keycloak.init).toHaveBeenCalled()
  })

  it('given disabled configured, when initialized, then the disabled service is initialized', async () => {
    const { wrapper, disabled } = await setupWrapper({ AUTH_SERVICE: 'disabled' })

    await wrapper.init()

    expect(disabled.init).toHaveBeenCalled()
  })

  it('given an unknown auth service, when initialized, then it rejects', async () => {
    const { wrapper } = await setupWrapper({ AUTH_SERVICE: 'foo' })

    await expect(wrapper.init()).rejects.toThrow('Configured AuthService not found')
  })

  it('given the auth service logs the user in, when initialized, then true is returned', async () => {
    const { wrapper } = await setupWrapper()

    await expect(wrapper.init()).resolves.toBe(true)
  })

  it('given the auth service logs the user in, when initialized, then the authenticated event is published', async () => {
    const { wrapper, publishAuthenticated } = await setupWrapper()

    await wrapper.init()

    expect(publishAuthenticated).toHaveBeenCalled()
  })

  it('given the auth service does not log the user in, when initialized, then false is returned', async () => {
    const { wrapper, keycloak } = await setupWrapper()
    vi.mocked(keycloak.init).mockResolvedValue(false)

    await expect(wrapper.init()).resolves.toBe(false)
  })

  it('given the auth service does not log the user in, when initialized, then nothing is published', async () => {
    const { wrapper, keycloak, publishAuthenticated } = await setupWrapper()
    vi.mocked(keycloak.init).mockResolvedValue(false)

    await wrapper.init()

    expect(publishAuthenticated).not.toHaveBeenCalled()
  })

  it('given no auth service yet, when the init result is read, then it is undefined', async () => {
    const { wrapper } = await setupWrapper()

    await expect(wrapper.getInitResult()).resolves.toBeUndefined()
  })

  it('given no auth service yet, when the header values are read, then they are empty', async () => {
    const { wrapper } = await setupWrapper()

    expect(wrapper.getHeaderValues()).toEqual({})
  })

  it('given an initialized wrapper, when the header values are read, then those of the service are returned', async () => {
    const { wrapper, keycloak } = await setupWrapper()
    vi.spyOn(keycloak, 'getHeaderValues').mockReturnValue({ Authorization: 'Bearer kc' })
    await wrapper.init()

    expect(wrapper.getHeaderValues()).toEqual({ Authorization: 'Bearer kc' })
  })

  it('given no auth service yet, when the token is updated, then it rejects', async () => {
    const { wrapper } = await setupWrapper()

    await expect(wrapper.updateTokenIfNeeded()).rejects.toBeUndefined()
  })

  it('given an initialized wrapper, when the token is updated, then the result of the service is returned', async () => {
    const { wrapper, keycloak } = await setupWrapper()
    vi.spyOn(keycloak, 'updateTokenIfNeeded').mockResolvedValue(true)
    await wrapper.init()

    await expect(wrapper.updateTokenIfNeeded()).resolves.toBe(true)
  })
})
