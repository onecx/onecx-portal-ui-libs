import { TestBed } from '@angular/core/testing'
import { RemoteComponent, RemoteComponentsTopic, Technologies } from '@onecx/integration-interface'
import { firstValueFrom } from 'rxjs'
import { PermissionService } from './permission.service'
import { SlotService } from './slot.service'

class MyModule {}

const shell = { registerRemotes: vi.fn(), loadRemote: vi.fn() }

const topics: RemoteComponentsTopic[] = []

function createComponent(overrides: Partial<RemoteComponent>): RemoteComponent {
  return {
    name: 'component',
    baseUrl: '/mfe',
    remoteEntryUrl: '/mfe/remoteEntry.js',
    appId: 'app',
    productName: 'product',
    exposedModule: './MyModule',
    remoteName: 'remote',
    technology: Technologies.Angular,
    ...overrides,
  }
}

async function loadType(overrides: Partial<RemoteComponent> = {}) {
  const topic = new RemoteComponentsTopic()
  topics.push(topic)
  const slots = [{ name: 'slot', components: ['component'] }]
  await topic.publish({ components: [createComponent(overrides)], slots })
  const [entry] = await firstValueFrom(TestBed.inject(SlotService).getComponentsForSlot('slot'))
  return entry.componentType
}

describe('SlotService remote loading', () => {
  beforeEach(() => {
    shell.loadRemote.mockReset().mockResolvedValue({ MyModule })
    vi.stubGlobal('onecxFederationInstance', shell)
    TestBed.configureTestingModule({
      providers: [{ provide: PermissionService, useValue: { getPermissions: () => Promise.resolve([]) } }],
    })
  })

  afterEach(() => {
    TestBed.resetTestingModule()
    topics.splice(0).forEach((topic) => topic.destroy())
    vi.unstubAllGlobals()
  })

  it.each(['./MyModule', 'MyModule'])(
    'given an Angular component exposing "%s", when loaded, then its exported class is used',
    async (exposedModule) => {
      await expect(loadType({ exposedModule })).resolves.toBe(MyModule)
      expect(shell.loadRemote).toHaveBeenCalledWith('product|app/MyModule')
    }
  )

  it('given a web component remote, when loaded, then there is no type and the remote is loaded', async () => {
    const type = await loadType({ technology: Technologies.WebComponentModule })

    expect(type).toBeUndefined()
    expect(shell.loadRemote).toHaveBeenCalledWith('product|app/MyModule')
  })

  it('given loading fails, when the type is awaited, then there is none', async () => {
    shell.loadRemote.mockRejectedValue(new Error('offline'))

    await expect(loadType()).resolves.toBeUndefined()
  })

  it('given there is no Shell federation instance, when the type is awaited, then there is none', async () => {
    vi.stubGlobal('onecxFederationInstance', undefined)

    await expect(loadType()).resolves.toBeUndefined()
    expect(shell.loadRemote).not.toHaveBeenCalled()
  })
})
