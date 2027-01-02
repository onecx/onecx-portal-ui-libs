/**
 * @vitest-environment jsdom
 */
import { acceleratorState } from '../declarations'
import { BroadcastChannelMock } from './mocks/broadcast-channel.mock'
import { TopicMessageType } from './topic-message-type'
import { TopicPublisher } from './topic-publisher'

const state = acceleratorState['@onecx/accelerator'].topic
const originalState = { ...state }
const postToWindow = vi.fn()
const opened: string[] = []

class RecordingChannel extends BroadcastChannelMock {
  constructor(name: string) {
    super(name)
    opened.push(name)
  }
}

// Another application listening on a channel of the publisher
function peerOn(channelName: string) {
  const types: string[] = []
  new BroadcastChannelMock(channelName).addEventListener('message', (event) => types.push(event.data.type))
  return types
}

const published = [TopicMessageType.TopicNext, TopicMessageType.TopicResolve]
const publisher = () => new TopicPublisher<string>('pub', 1)

beforeEach(() => {
  vi.stubGlobal('BroadcastChannel', RecordingChannel)
  vi.stubGlobal('postMessage', postToWindow)
  state.tabId = 7
})

afterEach(() => {
  opened.length = 0
  BroadcastChannelMock.listeners = {}
  Object.assign(state, originalState)
  postToWindow.mockReset()
  vi.unstubAllGlobals()
})

describe('TopicPublisher over window messages', () => {
  it('given BroadcastChannel is disabled, when a value is published, then TopicNext and its TopicResolve are posted', () => {
    state.useBroadcastChannel = false

    void publisher().publish('a')

    const [[next, nextOrigin], [resolve, resolveOrigin]] = postToWindow.mock.calls
    expect(next).toMatchObject({ type: TopicMessageType.TopicNext, name: 'pub', version: 1, data: 'a' })
    expect(resolve).toMatchObject({ type: TopicMessageType.TopicResolve, name: 'pub', version: 1, resolveId: next.id })
    expect([nextOrigin, resolveOrigin]).toEqual(['*', '*'])
    expect(opened).toEqual([])
  })

  it('given an environment without postMessage, when a value is published, then a TypeError naming postMessage is thrown', () => {
    state.useBroadcastChannel = false
    vi.stubGlobal('postMessage', undefined)

    expect(() => publisher().publish('a')).toThrow(new TypeError('postMessage is not available in this environment'))
  })

  it('given no BroadcastChannel in the environment, when a value is published, then it is posted to the window', () => {
    state.useBroadcastChannel = 'V2'
    vi.stubGlobal('BroadcastChannel', undefined)

    void publisher().publish('a')

    expect(postToWindow).toHaveBeenCalledWith(expect.objectContaining({ data: 'a' }), '*')
  })
})

describe('TopicPublisher over BroadcastChannel', () => {
  it('given BroadcastChannel V1, when a value is published, then it is sent over the V1 channel only', () => {
    state.useBroadcastChannel = true
    const v1 = peerOn('Topic-pub|1')
    const v2 = peerOn('TopicV2-pub|1-7')

    void publisher().publish('a')

    expect(v1).toEqual(published)
    expect(v2).toEqual([])
    expect(postToWindow).not.toHaveBeenCalled()
  })

  it('given BroadcastChannel V2, when a value is published, then it is sent over the channel of the tab only', () => {
    state.useBroadcastChannel = 'V2'
    const v1 = peerOn('Topic-pub|1')
    const v2 = peerOn('TopicV2-pub|1-7')

    void publisher().publish('a')

    expect(v2).toEqual(published)
    expect(v1).toEqual([])
    expect(postToWindow).not.toHaveBeenCalled()
  })

  it('given a publisher that has published, when it publishes again, then it opens no further channels', () => {
    state.useBroadcastChannel = 'V2'
    const subject = publisher()
    void subject.publish('a')

    void subject.publish('b')

    expect(opened).toEqual(['Topic-pub|1', 'TopicV2-pub|1-7'])
  })
})
