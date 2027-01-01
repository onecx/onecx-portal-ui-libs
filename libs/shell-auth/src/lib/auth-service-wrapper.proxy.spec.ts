import { removeShellGlobals, setupWrapper } from './auth-service-wrapper.spec-setup'

const GLOBALS = ['onecxAuth', 'onecxAngularAuth'] as const

async function setupInitialized() {
  const setup = await setupWrapper()
  vi.spyOn(setup.keycloak, 'getHeaderValues').mockReturnValue({ Authorization: 'Bearer kc' })
  vi.spyOn(setup.keycloak, 'updateTokenIfNeeded').mockResolvedValue(true)
  await setup.wrapper.init()
  return setup
}

describe('AuthServiceWrapper global proxies', () => {
  beforeEach(removeShellGlobals)

  afterEach(() => {
    vi.restoreAllMocks()
    removeShellGlobals()
  })

  it.each(GLOBALS)('given a wrapper, when %s reads the header values, then the wrapper answers', async (name) => {
    await setupInitialized()

    expect(window[name]?.authServiceProxy?.v1?.getHeaderValues()).toEqual({ Authorization: 'Bearer kc' })
  })

  it.each(GLOBALS)('given a wrapper, when %s updates the token, then the wrapper answers', async (name) => {
    await setupInitialized()

    await expect(window[name]?.authServiceProxy?.v1?.updateTokenIfNeeded()).resolves.toBe(true)
  })

  it.each(GLOBALS)('given an existing %s proxy, when the wrapper is created, then it is kept', async (name) => {
    const existing = {
      getHeaderValues: () => ({}),
      updateTokenIfNeeded: () => Promise.resolve(false),
    }
    window[name] = { authServiceProxy: { v1: existing } }

    await setupWrapper()

    expect(window[name]?.authServiceProxy?.v1).toBe(existing)
  })
})
