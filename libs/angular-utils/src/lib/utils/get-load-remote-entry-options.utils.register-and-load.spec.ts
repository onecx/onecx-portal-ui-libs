import { ModuleFederation } from '@module-federation/runtime-core'
import { createRemoteConfig, registerAndLoadRemote } from './get-load-remote-entry-options.utils'

const remote = createRemoteConfig('http://example.com/remoteEntry.js', 'my-remote')

describe('registerAndLoadRemote', () => {
  const loaded = { component: 'loaded' }
  let instance: ModuleFederation

  beforeEach(() => {
    instance = new ModuleFederation({ name: 'shell', remotes: [] })
    vi.spyOn(instance, 'registerRemotes').mockImplementation(() => undefined)
    vi.spyOn(instance, 'loadRemote').mockResolvedValue(loaded)
  })

  it('given a remote, when loaded, then it is registered once', async () => {
    await registerAndLoadRemote(instance, remote, './Comp')

    expect(instance.registerRemotes).toHaveBeenCalledExactlyOnceWith([remote])
  })

  it('given a relative exposed module, when loaded, then it is requested below the remote name', async () => {
    await registerAndLoadRemote(instance, remote, './Comp')

    expect(instance.loadRemote).toHaveBeenCalledWith('my-remote/Comp')
  })

  it('given a plain exposed module, when loaded, then its name is kept', async () => {
    await registerAndLoadRemote(instance, remote, 'Comp')

    expect(instance.loadRemote).toHaveBeenCalledWith('my-remote/Comp')
  })

  it('given a loadable module, when loaded, then the module is returned', async () => {
    const result = await registerAndLoadRemote(instance, remote, './Comp')

    expect(result).toBe(loaded)
  })
})
