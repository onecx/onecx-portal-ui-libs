import { firstValueFrom } from 'rxjs'
import { Technologies } from '@onecx/integration-interface'
import {
  createPermissionService,
  destroyRemoteComponentTopics,
  entriesOf,
  publishComponentsWithoutSlots,
  publishRemoteComponents,
  remoteComponent,
  renderSlotService,
  stubShell,
} from './slotContext.spec-setup'

const a = remoteComponent('a')
const b = remoteComponent('b')

describe('SlotProvider components of a slot', () => {
  afterEach(destroyRemoteComponentTopics)

  it('given a slot naming an unknown component, when it is resolved, then only the known ones are emitted', async () => {
    stubShell()
    await publishRemoteComponents([a, b], [{ name: 's', components: ['a', 'unknown'] }])

    const entries = await entriesOf(renderSlotService().service().getComponentsForSlot('s'), ['a-app'])

    expect(entries[0].remoteComponent).toStrictEqual(a)
  })

  it('given a slot without a mapping, when it is resolved, then an empty list is emitted', async () => {
    stubShell()
    await publishRemoteComponents([a], [{ name: 's', components: ['a'] }])

    await entriesOf(renderSlotService().service().getComponentsForSlot('other'), [])
  })

  it('given a publisher which sends no slots, when a slot is resolved, then an empty list is emitted', async () => {
    stubShell()
    // outside the typed contract: another application on the same topic may send components only
    await publishComponentsWithoutSlots([a])

    await entriesOf(renderSlotService().service().getComponentsForSlot('s'), [])
  })
})

describe('SlotProvider permissions and entries of a slot', () => {
  afterEach(destroyRemoteComponentTopics)

  it('given a component of a slot, when it is resolved, then it carries its permissions', async () => {
    stubShell()
    const permissionService = createPermissionService(['READ'])
    await publishRemoteComponents([a], [{ name: 's', components: ['a'] }])

    const [entry] = await entriesOf(renderSlotService(permissionService).service().getComponentsForSlot('s'), ['a-app'])

    await expect(entry.permissions).resolves.toEqual(['READ'])
    expect(permissionService.getPermissions).toHaveBeenCalledWith('a-app', 'a-product')
  })

  it('given another permission service, when a slot is resolved again, then the new one is asked', async () => {
    stubShell()
    await publishRemoteComponents([a], [{ name: 's', components: ['a'] }])
    const { service, provide } = renderSlotService(createPermissionService(['OLD']))

    provide(createPermissionService(['NEW']))
    const [entry] = await entriesOf(service().getComponentsForSlot('s'), ['a-app'])

    await expect(entry.permissions).resolves.toEqual(['NEW'])
  })
})

describe('SlotProvider repeated subscriptions', () => {
  afterEach(destroyRemoteComponentTopics)

  it('given a resolved slot, when it is subscribed twice, then both receive the same entries', async () => {
    stubShell()
    await publishRemoteComponents([a], [{ name: 's', components: ['a'] }])
    const source$ = renderSlotService().service().getComponentsForSlot('s')
    const first = await entriesOf(source$, ['a-app'])

    await expect(firstValueFrom(source$)).resolves.toBe(first)
  })
})

describe('SlotProvider components which cannot be prepared', () => {
  afterEach(destroyRemoteComponentTopics)

  it('given an Angular component, when the slot is resolved, then it is left out', async () => {
    const shell = stubShell()
    const angular = remoteComponent('ng', { technology: Technologies.Angular })
    await publishRemoteComponents([angular, a], [{ name: 's', components: ['ng', 'a'] }])

    await entriesOf(renderSlotService().service().getComponentsForSlot('s'), ['a-app'])

    expect(shell.registerRemotes).not.toHaveBeenCalledWith([expect.objectContaining({ name: 'ng-app' })], {
      force: true,
    })
  })

  it('given a remote which cannot be registered, when the slot is resolved, then the others are emitted', async () => {
    stubShell().registerRemotes.mockImplementationOnce(() => {
      throw new Error('broken remote')
    })
    await publishRemoteComponents([a, b], [{ name: 's', components: ['a', 'b'] }])

    await entriesOf(renderSlotService().service().getComponentsForSlot('s'), ['b-app'])
  })
})

describe('SlotProvider slot existence', () => {
  afterEach(destroyRemoteComponentTopics)

  it.each([
    { slot: 'filled', defined: true },
    { slot: 'empty', defined: false },
    { slot: 'missing', defined: false },
  ])('given the slot "$slot", when asked for components, then the answer is $defined', async ({ slot, defined }) => {
    await publishRemoteComponents(
      [a],
      [
        { name: 'filled', components: ['a'] },
        { name: 'empty', components: [] },
      ]
    )
    const answers: boolean[] = []

    const subscription = renderSlotService()
      .service()
      .isSomeComponentDefinedForSlot(slot)
      .subscribe((answer) => answers.push(answer))

    await vi.waitFor(() => expect(answers.at(-1)).toBe(defined))
    subscription.unsubscribe()
  })
})
