import { TestBed } from '@angular/core/testing'
import { Topic } from '@onecx/accelerator'
import {
  RemoteComponent,
  RemoteComponentsInfo,
  RemoteComponentsTopic,
  Technologies,
} from '@onecx/integration-interface'
import { firstValueFrom } from 'rxjs'
import { PermissionService } from './permission.service'
import { SlotComponentConfiguration, SlotService } from './slot.service'

const topics: { destroy(): void }[] = []

function createTopic() {
  const topic = new RemoteComponentsTopic()
  topics.push(topic)
  return topic
}

function createComponent(name: string): RemoteComponent {
  return {
    name,
    baseUrl: '/mfe',
    remoteEntryUrl: '/mfe/remoteEntry.js',
    appId: `${name}-app`,
    productName: `${name}-product`,
    exposedModule: './Module',
    remoteName: name,
    technology: Technologies.WebComponentModule,
  }
}

const a = createComponent('a')
const b = createComponent('b')

const info: RemoteComponentsInfo = {
  components: [a, b],
  slots: [
    { name: 'header', components: ['b', 'unknown', 'a'] },
    { name: 'empty', components: [] },
  ],
}

describe('SlotService slot content', () => {
  let service: SlotService

  beforeEach(() => {
    vi.stubGlobal('onecxFederationInstance', { registerRemotes: vi.fn(), loadRemote: vi.fn() })
    const getPermissions = (appId: string, productName: string) => Promise.resolve([`${appId}/${productName}`])
    TestBed.configureTestingModule({ providers: [{ provide: PermissionService, useValue: { getPermissions } }] })
    service = TestBed.inject(SlotService)
  })

  afterEach(() => {
    TestBed.resetTestingModule()
    topics.splice(0).forEach((topic) => topic.destroy())
    vi.unstubAllGlobals()
  })

  async function componentsFor(slotName: string): Promise<SlotComponentConfiguration[]> {
    await createTopic().publish(info)
    return firstValueFrom(service.getComponentsForSlot(slotName))
  }

  it('given a slot, when read, then its known components come in the order of the slot', async () => {
    const entries = await componentsFor('header')

    expect(entries.map((entry) => entry.remoteComponent)).toEqual([b, a])
    await expect(entries[0].permissions).resolves.toEqual(['b-app/b-product'])
  })

  it.each(['empty', 'unknown'])('given the slot "%s", when read, then it has no components', async (slotName) => {
    await expect(componentsFor(slotName)).resolves.toEqual([])
  })

  it('given a message without slots, when a slot is read, then it has no components', async () => {
    // A wire peer outside the typed contract: another application publishes no slots.
    const peer = new Topic<unknown>('remoteComponentsInfo', 1)
    topics.push(peer)
    await peer.publish({ components: [a] })

    await expect(firstValueFrom(service.getComponentsForSlot('header'))).resolves.toEqual([])
  })

  it.each([
    ['header', true],
    ['empty', false],
    ['unknown', false],
  ])('given the slot "%s", when asked for content, then the answer is %s', async (slotName, expected) => {
    await createTopic().publish(info)

    await expect(firstValueFrom(service.isSomeComponentDefinedForSlot(slotName))).resolves.toBe(expected)
  })

  it('given a topic was set, when a slot is read, then that topic is used', async () => {
    const topic = createTopic()
    service.remoteComponents$ = topic
    await topic.publish(info)

    expect(service.remoteComponents$).toBe(topic)
    await expect(firstValueFrom(service.isSomeComponentDefinedForSlot('header'))).resolves.toBe(true)
  })

  it('given the service, when initialized, then it is ready', async () => {
    await expect(service.init()).resolves.toBeUndefined()
  })

  it('given the topic was never used, when destroyed, then nothing fails', () => {
    expect(() => service.ngOnDestroy()).not.toThrow()
  })

  it('given a subscriber, when the service is destroyed, then later messages are not delivered', async () => {
    const received: boolean[] = []
    const witness: RemoteComponentsInfo[] = []
    service.isSomeComponentDefinedForSlot('header').subscribe((value) => received.push(value))
    const publisher = createTopic()
    await publisher.publish(info)
    await vi.waitFor(() => expect(received).toEqual([true]))

    service.ngOnDestroy()
    createTopic().subscribe((value) => witness.push(value))
    await publisher.publish({ components: [], slots: [] })
    await vi.waitFor(() => expect(witness).toContainEqual({ components: [], slots: [] }))

    expect(received).toEqual([true])
  })
})
