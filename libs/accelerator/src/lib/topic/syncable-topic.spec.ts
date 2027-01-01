import { SyncableTopic } from './syncable-topic'

const topics: SyncableTopic<string>[] = []

function createTopic(): SyncableTopic<string> {
  const topic = new SyncableTopic<string>('syncable-topic-spec', 1)
  topics.push(topic)
  return topic
}

describe('SyncableTopic', () => {
  afterEach(() => {
    topics.splice(0).forEach((topic) => topic.destroy())
  })

  it('given nothing was published, when the value is read, then it is undefined', () => {
    const topic = createTopic()

    expect(topic.getValue()).toBeUndefined()
  })

  it('given a published value, when the publishing topic is read, then it returns the value', async () => {
    const topic = createTopic()

    await topic.publish('published')

    await vi.waitFor(() => expect(topic.getValue()).toBe('published'))
  })

  it('given a second topic of the same name, when the first publishes, then the second returns the value', async () => {
    const publisher = createTopic()
    const receiver = createTopic()

    await publisher.publish('shared')

    await vi.waitFor(() => expect(receiver.getValue()).toBe('shared'))
  })
})
