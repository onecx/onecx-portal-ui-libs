/**
 * @vitest-environment jsdom
 */
import { map } from 'rxjs'
import { acceleratorState } from '../declarations'
import { BroadcastChannelMock } from './mocks/broadcast-channel.mock'
import { Topic } from './topic'

const state = acceleratorState['@onecx/accelerator'].topic
const originalState = { ...state }
const topics: Topic<string | undefined>[] = []

function createTopic(name = 'news', version = 1): Topic<string | undefined> {
  const topic = new Topic<string | undefined>(name, version)
  topics.push(topic)
  return topic
}

function receivedBy(topic: Topic<string | undefined>): (string | undefined)[] {
  const received: (string | undefined)[] = []
  topic.subscribe((value) => received.push(value))
  return received
}

const flush = () => new Promise((resolve) => setTimeout(resolve))

beforeEach(() => {
  vi.stubGlobal('BroadcastChannel', BroadcastChannelMock)
  state.useBroadcastChannel = 'V2'
  state.initDate = 0
  BroadcastChannelMock.asyncCalls = true
})

afterEach(async () => {
  topics.splice(0).forEach((topic) => topic.destroy())
  await flush() // messages still on their way find no listener
  BroadcastChannelMock.asyncCalls = false
  BroadcastChannelMock.listeners = {}
  Object.assign(state, originalState)
  vi.unstubAllGlobals()
})

describe('Topic publish and subscribe', () => {
  it('given a subscriber, when a value is published, then it has the value once the publish promise resolves', async () => {
    const topic = createTopic()
    const received = receivedBy(topic)

    await topic.publish('a')

    expect(received).toEqual(['a'])
  })

  it('given asynchronous delivery, when publish is not awaited, then the subscriber has nothing yet', async () => {
    const topic = createTopic()
    const received = receivedBy(topic)

    const delivery = topic.publish('a')
    const beforeDelivery = [...received]
    await delivery

    expect(beforeDelivery).toEqual([])
    expect(received).toEqual(['a'])
  })

  it('given two topics with the same name and version, when one publishes, then the other receives the value', async () => {
    const publisher = createTopic()
    const received = receivedBy(createTopic())

    await publisher.publish('a')

    await vi.waitFor(() => expect(received).toEqual(['a']))
  })

  it('given two topics, when they publish one after the other, then each receives both values in order', async () => {
    const first = createTopic()
    const second = createTopic()
    const firstReceived = receivedBy(first)
    const secondReceived = receivedBy(second)

    await first.publish('a')
    await vi.waitFor(() => expect(secondReceived).toEqual(['a']))
    await second.publish('b')

    await vi.waitFor(() => expect(firstReceived).toEqual(['a', 'b']))
    expect(secondReceived).toEqual(['a', 'b'])
  })

  it('given a published value, when a new topic of the same name subscribes, then it receives that value', async () => {
    await createTopic().publish('a')

    const received = receivedBy(createTopic())

    await vi.waitFor(() => expect(received).toEqual(['a']))
  })

  it('given a topic of another name, when values are published, then it receives only those of its own name', async () => {
    const received = receivedBy(createTopic('other'))

    await createTopic('news').publish('not for you')
    await createTopic('other').publish('for you')

    await vi.waitFor(() => expect(received).toEqual(['for you']))
  })

  it('given a topic of another version, when values are published, then it receives only those of its own version', async () => {
    const received = receivedBy(createTopic('news', 2))

    await createTopic('news', 1).publish('not for you')
    await createTopic('news', 2).publish('for you')

    await vi.waitFor(() => expect(received).toEqual(['for you']))
  })

  it('given a subscriber, when undefined is published, then the subscriber receives undefined', async () => {
    const topic = createTopic()
    const received = receivedBy(topic)

    await topic.publish(undefined)

    expect(received).toStrictEqual([undefined])
  })
})

describe('Topic before its first value', () => {
  it('given a topic without a value, when a subscriber subscribes, then it receives only values published later', async () => {
    const topic = createTopic()
    const received = receivedBy(topic)
    const beforePublish = [...received]

    await topic.publish('a')

    expect(beforePublish).toEqual([])
    expect(received).toEqual(['a'])
  })

  it('given a topic without a value, when nothing is published, then it is not initialised', async () => {
    const initialised = vi.fn()

    void createTopic().isInitialized.then(initialised)
    await flush()

    expect(initialised).not.toHaveBeenCalled()
  })

  it('given a topic without a value, when a value is published, then it is initialised', async () => {
    const topic = createTopic()

    await topic.publish('a')

    await expect(topic.isInitialized).resolves.toBeUndefined()
  })
})

describe('Topic as an rxjs source', () => {
  it('given an operator pipeline, when a value is published, then the pipeline emits the mapped value', async () => {
    const topic = createTopic()
    const lengths: number[] = []
    topic.pipe(map((value) => value?.length ?? 0)).subscribe((length) => lengths.push(length))

    await topic.publish('four')

    expect(lengths).toEqual([4])
  })

  it('given the observable of a topic, when a value is published, then the observable emits it', async () => {
    const topic = createTopic()
    const received: (string | undefined)[] = []
    topic.asObservable().subscribe((value) => received.push(value))

    await topic.publish('a')

    expect(received).toEqual(['a'])
  })

  it('given an observer object, when a value is published, then its next receives the value', async () => {
    const topic = createTopic()
    const next = vi.fn()
    topic.subscribe({ next })

    await topic.publish('a')

    expect(next).toHaveBeenCalledWith('a')
  })
})
