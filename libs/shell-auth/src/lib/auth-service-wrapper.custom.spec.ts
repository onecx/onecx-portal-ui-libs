import { ModuleFederation } from '@module-federation/runtime-core'
import type { CONFIG_KEY } from '@onecx/angular-integration-interface'
import { Injectables, type AuthServiceFactory } from './auth.service'
import { createAuthService, removeShellGlobals, setupWrapper } from './auth-service-wrapper.spec-setup'

const CUSTOM: Partial<Record<CONFIG_KEY, string>> = {
  AUTH_SERVICE: 'custom',
  AUTH_SERVICE_CUSTOM_URL: 'https://auth.example/remoteEntry.js',
}

/** Installs a shell module federation instance that serves `remoteModule` without any network. */
function givenShellInstance(remoteModule: unknown) {
  const instance = new ModuleFederation({ name: 'onecx-shell-ui', remotes: [] })
  vi.stubGlobal('onecxFederationInstance', instance)
  return {
    registerRemotes: vi.spyOn(instance, 'registerRemotes').mockImplementation(() => undefined),
    loadRemote: vi.spyOn(instance, 'loadRemote').mockResolvedValue(remoteModule),
  }
}

async function initWithFactory(factory: AuthServiceFactory, config = CUSTOM) {
  const remote = givenShellInstance({ default: factory })
  const setup = await setupWrapper(config)
  await setup.wrapper.init()
  return { ...setup, ...remote }
}

describe('AuthServiceWrapper with a custom auth service', () => {
  beforeEach(removeShellGlobals)

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    removeShellGlobals()
  })

  it('given no URL, when initialized, then it rejects', async () => {
    const { wrapper } = await setupWrapper({ AUTH_SERVICE: 'custom' })

    await expect(wrapper.init()).rejects.toThrow('URL of the custom auth service is not defined')
  })

  it('given no shell module federation instance, when initialized, then it rejects', async () => {
    const { wrapper } = await setupWrapper(CUSTOM)

    await expect(wrapper.init()).rejects.toThrow('Shell module federation instance not found')
  })

  it('given the remote module cannot be loaded, when initialized, then it rejects', async () => {
    givenShellInstance(null)
    const { wrapper } = await setupWrapper(CUSTOM)

    await expect(wrapper.init()).rejects.toThrow('Failed to load custom auth service module')
  })

  it('given a factory module, when initialized, then the created service is used', async () => {
    const { wrapper } = await initWithFactory(() => createAuthService())

    expect(wrapper.getHeaderValues()).toEqual({ Authorization: 'Bearer custom' })
  })

  it('given only a URL, when initialized, then that remote is registered in the default share scope', async () => {
    const { registerRemotes } = await initWithFactory(() => createAuthService())

    expect(registerRemotes).toHaveBeenCalledWith([
      { type: 'module', entry: CUSTOM.AUTH_SERVICE_CUSTOM_URL, name: 'custom-auth-service', shareScope: 'default' },
    ])
  })

  it('given only a URL, when initialized, then the default module of that remote is loaded', async () => {
    const { loadRemote } = await initWithFactory(() => createAuthService())

    expect(loadRemote).toHaveBeenCalledWith('custom-auth-service/CustomAuth')
  })

  it('given a module name, when initialized, then that module is loaded', async () => {
    const config = { ...CUSTOM, AUTH_SERVICE_CUSTOM_MODULE_NAME: './OtherAuth' }

    const { loadRemote } = await initWithFactory(() => createAuthService(), config)

    expect(loadRemote).toHaveBeenCalledWith('custom-auth-service/OtherAuth')
  })

  it('given a share scope, when initialized, then the remote is registered in it', async () => {
    const config = { ...CUSTOM, CUSTOM_AUTH_SHARE_SCOPE: 'react_19' }

    const { registerRemotes } = await initWithFactory(() => createAuthService(), config)

    expect(registerRemotes).toHaveBeenCalledWith([expect.objectContaining({ shareScope: 'react_19' })])
  })

  it('given a factory asking for the Keycloak service, when initialized, then it gets that service', async () => {
    let received: unknown

    const { keycloak } = await initWithFactory(async (inject) => {
      received = await inject(Injectables.KEYCLOAK_AUTH_SERVICE)
      return createAuthService()
    })

    expect(received).toBe(keycloak)
  })

  it('given a factory asking for the config, when initialized, then it gets the config', async () => {
    let received: unknown

    await initWithFactory(async (inject) => {
      received = await inject(Injectables.CONFIG)
      return createAuthService()
    })

    expect(received).toEqual(CUSTOM)
  })

  it('given a remote built for a newer shell, when it asks for an unknown injectable, then it rejects', async () => {
    // The remote is another application: it is not bound to the injectables this version knows.
    const factory = async (inject: (injectable: string) => unknown) => {
      await inject('USER_PROFILE')
      return createAuthService()
    }
    givenShellInstance({ default: factory })
    const { wrapper } = await setupWrapper(CUSTOM)

    await expect(wrapper.init()).rejects.toThrow('unknown injectable type')
  })
})
