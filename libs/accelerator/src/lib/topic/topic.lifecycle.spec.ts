/**
 * @vitest-environment jsdom
 */
import { Observable } from 'rxjs'
import { acceleratorState } from '../declarations'
import { ensureProperty } from '../utils/ensure-property.utils'
import { BroadcastChannelMock } from './mocks/broadcast-channel.mock'
import { Topic } from './topic'

const state = acceleratorState['@onecx/accelerator'].topic
const originalState = { ...state }
const topics: Topic<string>[] = []
const closed: string[] = []

class RecordingChannel extends BroadcastChannelMock {
  override close(): void {
    closed.push(this.name)
    super.close()
  }
}

function createTopic(): Topic<string> {
  const topic = new Topic<string>('life', 1, false)
  topics.push(topic)
  return topic
}

function receivedBy(source: Topic<string> | Observable<string>): string[] {
  const received: string[] = []
  source.subscribe((value: string) => received.push(value))
  return received
}

beforeEach(() => {
  vi.stubGlobal('BroadcastChannel', RecordingChannel)
  state.useBroadcastChannel = 'V2'
  state.tabId = 3
})

afterEach(() => {
  vi.unstubAllGlobals() // first, so that destroy can remove the window listeners again
  topics.splice(0).forEach((topic) => topic.destroy())
  closed.length = 0
  BroadcastChannelMock.listeners = {}
  Object.assign(state, originalState)
})

describe('Topic deprecated rxjs members', () => {
  it('given forEach is running, when values are published, then the callback receives them', async () => {
    const topic = createTopic()
    const received: string[] = []
    void topic.forEach((value) => received.push(value))

    await topic.publish('a')

    expect(received).toEqual(['a'])
  })

  it('given a pending toPromise, when a value is published, then it stays pending as the topic never completes', async () => {
    const topic = createTopic()
    const settled = vi.fn()
    void topic.toPromise().then(settled)

    await topic.publish('a')
    await new Promise((resolve) => setTimeout(resolve))

    expect(settled).not.toHaveBeenCalled()
  })

  it('given an observable built from source and operator, when a value is published, then it emits the value', async () => {
    const topic = createTopic()
    const rebuilt = new Observable<string>()
    rebuilt.source = topic.source
    rebuilt.operator = topic.operator
    const received = receivedBy(rebuilt)

    await topic.publish('a')

    expect(received).toEqual(['a'])
  })

  it('given a lifted operator, when the result is subscribed, then the operator reads the values of the topic', async () => {
    const topic = createTopic()
    const received: string[] = []
    const lifted = topic.lift((source: Observable<string>) => {
      source.subscribe((value) => received.push(value))
      return source
    })
    lifted.subscribe()

    await topic.publish('a')

    expect(received).toEqual(['a'])
  })
})

describe('Topic destroy', () => {
  it.each([true, 'V2'] as const)(
    'given a destroyed topic using channel mode %s, when another topic publishes, then only the live one receives',
    async (mode) => {
      state.useBroadcastChannel = mode
      const destroyed = createTopic()
      const destroyedReceived = receivedBy(destroyed)
      const liveReceived = receivedBy(createTopic())

      destroyed.destroy()
      await createTopic().publish('a')

      expect(liveReceived).toEqual(['a'])
      expect(destroyedReceived).toEqual([])
    }
  )

  it('given a topic that has published, when it is destroyed, then all its channels are closed', () => {
    const topic = createTopic()
    void topic.publish('a')

    topic.destroy()

    expect(closed.sort()).toEqual(['Topic-life|1', 'Topic-life|1', 'TopicV2-life|1-3', 'TopicV2-life|1-3'])
  })

  it('given a destroyed topic, when it is destroyed again, then no error is raised', () => {
    const topic = createTopic()
    topic.destroy()

    expect(() => topic.destroy()).not.toThrow()
  })

  it('given an environment without removeEventListener, when a topic is destroyed, then its channels are closed', () => {
    vi.stubGlobal('removeEventListener', undefined)
    const topic = createTopic()

    topic.destroy()

    expect(closed.sort()).toEqual(['Topic-life|1', 'TopicV2-life|1-3'])
  })
})

describe('Topic statistics', () => {
  // The counters are the documented way to find leaked topics (dev-docs, topic lifecycle, "Debugging")
  const stats = ensureProperty(acceleratorState, ['@onecx/accelerator', 'topic', 'statsEnabled'], false)
  const countersOf = () =>
    ensureProperty(stats, ['@onecx/accelerator', 'topic', 'stats'], {
      instancesCreated: {} as Record<string, number>,
      messagesPublished: {} as Record<string, Record<string, number>>,
    })['@onecx/accelerator'].topic.stats

  afterEach(() => {
    stats['@onecx/accelerator'].topic.statsEnabled = false
  })

  it('given statistics are enabled, when a topic is created and publishes, then instance and message are counted', () => {
    stats['@onecx/accelerator'].topic.statsEnabled = true
    const topic = new Topic<string>('counted', 1, false)
    topics.push(topic)

    void topic.publish('a')

    expect(countersOf().instancesCreated['counted']).toBe(1)
    expect(countersOf().messagesPublished['counted']).toEqual({ TopicNext: 1, TopicGet: 0, TopicResolve: 1 })
  })
})
