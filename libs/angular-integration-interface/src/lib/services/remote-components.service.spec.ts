import { TestBed } from '@angular/core/testing'
import { RemoteComponentsInfo, RemoteComponentsTopic } from '@onecx/integration-interface'
import { RemoteComponentsService } from './remote-components.service'

const info: RemoteComponentsInfo = { components: [], slots: [{ name: 'slot', components: ['component'] }] }

const topics: RemoteComponentsTopic[] = []

function createTopic() {
  const topic = new RemoteComponentsTopic()
  topics.push(topic)
  const received: RemoteComponentsInfo[] = []
  topic.subscribe((value) => received.push(value))
  return { topic, received }
}

describe('RemoteComponentsService', () => {
  let service: RemoteComponentsService

  beforeEach(() => {
    service = TestBed.inject(RemoteComponentsService)
  })

  afterEach(() => {
    topics.splice(0).forEach((topic) => topic.destroy())
  })

  it('given published remote components, when a subscriber reads the list, then it receives them', async () => {
    await createTopic().topic.publish(info)
    const received: RemoteComponentsInfo[] = []

    service.remoteComponents$.subscribe((value) => received.push(value))

    await vi.waitFor(() => expect(received).toEqual([info]))
  })

  it('given a replaced topic, when the topic is read, then the replacement is returned', () => {
    const replacement = createTopic().topic

    service.remoteComponents$ = replacement

    expect(service.remoteComponents$).toBe(replacement)
  })

  it('given a destroyed service, when remote components are published, then its topic receives nothing', async () => {
    const received: RemoteComponentsInfo[] = []
    service.remoteComponents$.subscribe((value) => received.push(value))
    const other = createTopic()

    service.ngOnDestroy()
    await other.topic.publish(info)

    await vi.waitFor(() => expect(other.received).toEqual([info]))
    expect(received).toEqual([])
  })

  it('given a topic that was never read, when the service is destroyed, then nothing fails', () => {
    expect(() => service.ngOnDestroy()).not.toThrow()
  })
})
