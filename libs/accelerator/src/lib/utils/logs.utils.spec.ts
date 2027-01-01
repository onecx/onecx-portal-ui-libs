import { TopicMessageType } from '../topic/topic-message-type'
import { increaseInstanceCount, increaseMessageCount, isStatsEnabled } from './logs.utils'

interface TopicState {
  statsEnabled?: boolean
  stats?: {
    messagesPublished?: Record<string, Record<TopicMessageType, number>>
    instancesCreated?: Record<string, number>
  }
}

// The page-wide state that apps and the tracing documentation read.
function givenTopicState(topic: TopicState) {
  vi.stubGlobal('@onecx/accelerator', { topic })
  return topic
}

describe('logs.utils', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it.each([true, false])('given statsEnabled is %s, when isStatsEnabled is called, then it says so', (statsEnabled) => {
    givenTopicState({ statsEnabled })

    expect(isStatsEnabled()).toBe(statsEnabled)
  })

  it('given statsEnabled was never set, when isStatsEnabled is called, then statistics are disabled', () => {
    givenTopicState({})

    expect(isStatsEnabled()).toBe(false)
  })

  it('given a page without topic state yet, when isStatsEnabled is called, then statistics are disabled', () => {
    vi.stubGlobal('@onecx/accelerator', {})

    expect(isStatsEnabled()).toBe(false)
  })

  it('given statistics are disabled, when messages and instances are counted, then no counter is created', () => {
    const topic = givenTopicState({ statsEnabled: false })

    increaseMessageCount('t', TopicMessageType.TopicNext)
    increaseInstanceCount('t')

    expect([topic.stats?.messagesPublished?.['t'], topic.stats?.instancesCreated?.['t']]).toEqual([
      undefined,
      undefined,
    ])
  })

  it('given existing counters and disabled statistics, when counted again, then the counters stay', () => {
    const counts = { TopicNext: 1, TopicGet: 0, TopicResolve: 0 }
    const stats = { messagesPublished: { t: counts }, instancesCreated: { t: 1 } }
    givenTopicState({ statsEnabled: false, stats })

    increaseMessageCount('t', TopicMessageType.TopicNext)
    increaseInstanceCount('t')

    expect(stats).toEqual({
      messagesPublished: { t: { TopicNext: 1, TopicGet: 0, TopicResolve: 0 } },
      instancesCreated: { t: 1 },
    })
  })
})

describe('logs.utils with statistics enabled', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it.each([
    [TopicMessageType.TopicNext, { TopicNext: 2, TopicGet: 0, TopicResolve: 0 }],
    [TopicMessageType.TopicGet, { TopicNext: 0, TopicGet: 2, TopicResolve: 0 }],
    [TopicMessageType.TopicResolve, { TopicNext: 0, TopicGet: 0, TopicResolve: 2 }],
  ])('given two %s messages of a topic, when counted, then only that kind counts two', (type, counts) => {
    const topic = givenTopicState({ statsEnabled: true })

    increaseMessageCount('t', type)
    increaseMessageCount('t', type)

    expect(topic.stats?.messagesPublished).toEqual({ t: counts })
  })

  it('given messages of two topics, when counted, then each topic has its own counter', () => {
    const topic = givenTopicState({ statsEnabled: true })

    increaseMessageCount('a', TopicMessageType.TopicNext)
    increaseMessageCount('b', TopicMessageType.TopicGet)

    expect(topic.stats?.messagesPublished).toEqual({
      a: { TopicNext: 1, TopicGet: 0, TopicResolve: 0 },
      b: { TopicNext: 0, TopicGet: 1, TopicResolve: 0 },
    })
  })

  it('given instances of two topics, when counted, then each topic has the number of its instances', () => {
    const topic = givenTopicState({ statsEnabled: true })

    increaseInstanceCount('a')
    increaseInstanceCount('a')
    increaseInstanceCount('b')

    expect(topic.stats?.instancesCreated).toEqual({ a: 2, b: 1 })
  })
})
