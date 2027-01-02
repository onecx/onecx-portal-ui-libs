/**
 * @vitest-environment jsdom
 */
import { acceleratorState } from '../declarations'
import { BroadcastChannelMock } from './mocks/broadcast-channel.mock'
import { Topic } from './topic'
import { TopicDataMessage } from './topic-data-message'
import { TopicMessage } from './topic-message'
import { TopicMessageType } from './topic-message-type'
import { TopicResolveMessage } from './topic-resolve-message'

const state = acceleratorState['@onecx/accelerator'].topic
const originalState = { ...state }
const topics: Topic<string>[] = []
const postToWindow = vi.fn()
const realChannels: BroadcastChannel[] = []

function createTopic(): Topic<string> {
  const topic = new Topic<string>('channel', 1, false)
  topics.push(topic)
  return topic
}

function receivedBy(topic: Topic<string>): string[] {
  const received: string[] = []
  topic.subscribe((value) => received.push(value))
  return received
}

// Another application listening on, or sending over, a channel of the topic
function peerOn(channelName: string) {
  const channel = new BroadcastChannelMock(channelName)
  const types: string[] = []
  channel.addEventListener('message', (event) => types.push(event.data.type))
  return { channel, types }
}

const next = (value: string) => new TopicDataMessage(TopicMessageType.TopicNext, 'channel', 1, value)
const fromWindow = (data: TopicMessage) => window.dispatchEvent(new MessageEvent('message', { data }))
const published = [TopicMessageType.TopicNext, TopicMessageType.TopicResolve]

beforeEach(() => {
  vi.stubGlobal('BroadcastChannel', BroadcastChannelMock)
  vi.stubGlobal('postMessage', postToWindow)
  state.tabId = 7
})

afterEach(() => {
  topics.splice(0).forEach((topic) => topic.destroy())
  realChannels.splice(0).forEach((channel) => channel.close())
  BroadcastChannelMock.listeners = {}
  Object.assign(state, originalState)
  postToWindow.mockReset()
  vi.unstubAllGlobals()
})

describe('Topic channel selection', () => {
  it('given BroadcastChannel V1, when a value is published, then it is sent over the V1 channel only', () => {
    state.useBroadcastChannel = true
    const v1 = peerOn('Topic-channel|1')
    const v2 = peerOn('TopicV2-channel|1-7')

    void createTopic().publish('a')

    expect(v1.types).toEqual(published)
    expect(v2.types).toEqual([])
    expect(postToWindow).not.toHaveBeenCalled()
  })

  it('given BroadcastChannel V2, when a value is published, then it is sent over the channel of the tab only', () => {
    state.useBroadcastChannel = 'V2'
    const v1 = peerOn('Topic-channel|1')
    const v2 = peerOn('TopicV2-channel|1-7')

    void createTopic().publish('a')

    expect(v2.types).toEqual(published)
    expect(v1.types).toEqual([])
    expect(postToWindow).not.toHaveBeenCalled()
  })

  it('given V2 topics of two tabs, when one tab publishes, then the other tab does not receive the value', async () => {
    state.useBroadcastChannel = 'V2'
    state.tabId = 2
    const otherTab = createTopic()
    const otherReceived = receivedBy(otherTab)
    state.tabId = 7

    await createTopic().publish('tab seven')
    state.tabId = 2
    await otherTab.publish('tab two')

    expect(otherReceived).toEqual(['tab two'])
  })

  it('given BroadcastChannel V2, when a value arrives on the V1 channel, then it is received and V1 is used from then on', () => {
    state.useBroadcastChannel = 'V2'
    const topic = createTopic()
    const received = receivedBy(topic)
    const v1 = peerOn('Topic-channel|1')

    v1.channel.postMessage(next('from an older library'))
    v1.types.length = 0
    void topic.publish('answer')

    expect(received).toEqual(['from an older library', 'answer'])
    expect(v1.types).toEqual(published)
  })
})

describe('Topic fallback to window messages', () => {
  it.each([
    ['TopicNext', next('old')],
    ['TopicGet', new TopicMessage(TopicMessageType.TopicGet, 'channel', 1)],
    ['TopicResolve', new TopicResolveMessage(TopicMessageType.TopicResolve, 'another', 1, -1)],
  ])(
    'given a %s from an older library on the window, when publishing afterwards, then the window is used',
    (_, message) => {
      state.useBroadcastChannel = true
      const topic = createTopic()
      const v1 = peerOn('Topic-channel|1')
      fromWindow(message)
      postToWindow.mockClear()

      void topic.publish('a')

      expect(postToWindow).toHaveBeenCalledWith(expect.objectContaining({ data: 'a' }), '*')
      expect(v1.types).toEqual([])
    }
  )

  it('given window messages are in use, when a value arrives on a channel, then a new topic does not receive it', () => {
    state.useBroadcastChannel = false
    const received = receivedBy(createTopic())

    peerOn('Topic-channel|1').channel.postMessage(next('over the channel'))
    peerOn('TopicV2-channel|1-7').channel.postMessage(next('over the V2 channel'))
    fromWindow(next('over the window'))

    expect(received).toEqual(['over the window'])
  })

  it('given no BroadcastChannel in the environment, when a value is published, then it travels over window messages', async () => {
    vi.unstubAllGlobals()
    vi.stubGlobal('BroadcastChannel', undefined)
    state.useBroadcastChannel = 'V2'
    const received = receivedBy(createTopic())

    await createTopic().publish('a')

    await vi.waitFor(() => expect(received).toEqual(['a']))
  })

  it('given an environment without window events, when values arrive, then only the channel delivers them', () => {
    vi.stubGlobal('addEventListener', undefined)
    state.useBroadcastChannel = true
    const received = receivedBy(createTopic())

    fromWindow(next('over the window'))
    peerOn('Topic-channel|1').channel.postMessage(next('over the channel'))

    expect(received).toEqual(['over the channel'])
  })
})

describe('Topic with the BroadcastChannel of the environment', () => {
  it('given another application, when it sends a value over the V1 channel, then the topic receives it', async () => {
    vi.unstubAllGlobals()
    state.useBroadcastChannel = true
    const received = receivedBy(createTopic())
    const otherApplication = new BroadcastChannel('Topic-channel|1')
    realChannels.push(otherApplication)

    otherApplication.postMessage(next('from another application'))

    await vi.waitFor(() => expect(received).toEqual(['from another application']))
  })
})
