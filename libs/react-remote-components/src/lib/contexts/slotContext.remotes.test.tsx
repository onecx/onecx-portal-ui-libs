import { lastValueFrom } from 'rxjs'
import { Technologies } from '@onecx/integration-interface'
import {
  destroyRemoteComponentTopics,
  entriesOf,
  publishRemoteComponents,
  remoteComponent,
  renderSlotService,
  stubShell,
} from './slotContext.spec-setup'

describe('SlotProvider remote registration', () => {
  afterEach(destroyRemoteComponentTopics)

  it.each([
    { technology: Technologies.WebComponentScript, type: 'script' },
    { technology: Technologies.WebComponentModule, type: 'module' },
  ])('given a $technology component, when the slot is resolved, then it is registered as $type', async (scenario) => {
    const shell = stubShell()
    const component = remoteComponent('a', { technology: scenario.technology })
    await publishRemoteComponents([component], [{ name: 's', components: ['a'] }])

    await entriesOf(renderSlotService().service().getComponentsForSlot('s'), ['a-app'])

    expect(shell.registerRemotes).toHaveBeenCalledWith(
      [{ name: 'a-app', entry: component.remoteEntryUrl, type: scenario.type }],
      { force: true }
    )
  })

  it('given a component of a slot, when it is resolved, then its module is loaded', async () => {
    const module = { default: () => null }
    stubShell().loadRemote.mockResolvedValue(module)
    await publishRemoteComponents([remoteComponent('a')], [{ name: 's', components: ['a'] }])

    const [entry] = await entriesOf(renderSlotService().service().getComponentsForSlot('s'), ['a-app'])

    await expect(entry.componentType).resolves.toBe(module)
  })
})

describe('SlotProvider loading a component', () => {
  afterEach(destroyRemoteComponentTopics)

  it.each([
    { exposedModule: './Mod', id: 'a-app/Mod' },
    { exposedModule: 'Mod', id: 'a-app/Mod' },
    { exposedModule: 'dir/./Mod', id: 'a-app/dir/./Mod' },
  ])('given the exposed module $exposedModule, when it is loaded, then the shell loads $id', async (scenario) => {
    const shell = stubShell()

    await renderSlotService()
      .service()
      .loadComponent(remoteComponent('a', { exposedModule: scenario.exposedModule }))

    expect(shell.loadRemote).toHaveBeenCalledWith(scenario.id)
  })
})

describe('SlotProvider loading problems and changes', () => {
  afterEach(destroyRemoteComponentTopics)

  it('given a remote which fails to load, when it is loaded, then the result is undefined', async () => {
    stubShell().loadRemote.mockRejectedValue(new Error('Load failed'))

    await expect(renderSlotService().service().loadComponent(remoteComponent('a'))).resolves.toBeUndefined()
  })

  it('given a new shell instance, when a component is loaded after a render, then the new instance loads it', async () => {
    stubShell()
    const { service, rerender } = renderSlotService()
    const shell = stubShell()
    shell.loadRemote.mockResolvedValue('new module')

    rerender()

    await expect(service().loadComponent(remoteComponent('a'))).resolves.toBe('new module')
  })
})

describe('SlotProvider without shell module federation', () => {
  afterEach(destroyRemoteComponentTopics)

  it('given no shell instance, when a slot is resolved, then an empty list ends the stream', async () => {
    await publishRemoteComponents([remoteComponent('a')], [{ name: 's', components: ['a'] }])

    await expect(lastValueFrom(renderSlotService().service().getComponentsForSlot('s'))).resolves.toEqual([])
  })

  it('given no shell instance, when a component is loaded, then the result is undefined', async () => {
    await expect(renderSlotService().service().loadComponent(remoteComponent('a'))).resolves.toBeUndefined()
  })
})
