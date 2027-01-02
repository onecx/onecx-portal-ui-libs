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
const laterListener = vi.fn()
const onError = vi.fn()

function createTopic(sendGetMessage = false): Topic<string> {
  const topic = new Topic<string>('shake', 1, sendGetMessage)
  topics.push(topic)
  return topic
}

const fromWindow = (data: unknown) => window.dispatchEvent(new MessageEvent('message', { data }))
const get = () => new TopicMessage(TopicMessageType.TopicGet, 'shake', 1)
const resolve = (id: number) => new TopicResolveMessage(TopicMessageType.TopicResolve, 'shake', 1, id)
const getRequest = expect.objectContaining({ type: TopicMessageType.TopicGet, name: 'shake', version: 1 })

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('postMessage', postToWindow)
  state.useBroadcastChannel = false
  state.initDate = Date.now()
})

afterEach(() => {
  window.removeEventListener('message', laterListener)
  window.removeEventListener('error', onError)
  onError.mockReset()
  topics.splice(0).forEach((topic) => topic.destroy())
  BroadcastChannelMock.listeners = {}
  Object.assign(state, originalState)
  postToWindow.mockReset()
  laterListener.mockReset()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('Topic answering a TopicGet', () => {
  it('given a value, when it is requested over the window, then later listeners do not get the request', () => {
    createTopic()
    window.addEventListener('message', laterListener)
    fromWindow(new TopicDataMessage(TopicMessageType.TopicNext, 'shake', 1, 'value'))
    laterListener.mockClear()

    fromWindow(get())

    expect(postToWindow).toHaveBeenCalledWith(expect.objectContaining({ data: 'value' }), '*')
    expect(laterListener).not.toHaveBeenCalled()
  })

  it('given no value, when it is requested over the window, then nothing is answered and the request goes on', () => {
    createTopic()
    window.addEventListener('message', laterListener)

    fromWindow(get())

    expect(postToWindow).not.toHaveBeenCalled()
    expect(laterListener).toHaveBeenCalledTimes(1)
  })

  it('given a value, when it is requested over a channel, then it is answered over the channel', () => {
    vi.stubGlobal('BroadcastChannel', BroadcastChannelMock)
    state.useBroadcastChannel = true
    void createTopic().publish('value')
    const peer = new BroadcastChannelMock('Topic-shake|1')
    const answers = vi.fn()
    peer.addEventListener('message', (event) => answers(event.data.data))

    peer.postMessage(get())

    expect(answers).toHaveBeenCalledWith('value')
  })
})

describe('Topic requesting its value', () => {
  it('given a topic created within two seconds of the init, when less than 100 ms pass, then it has not asked', () => {
    state.initDate = Date.now() - 1999
    createTopic(true)

    vi.advanceTimersByTime(99)

    expect(postToWindow).not.toHaveBeenCalled()
  })

  it('given a topic created two seconds after the init, when it is created, then it asks at once', () => {
    state.initDate = Date.now() - 2000

    createTopic(true)

    expect(postToWindow).toHaveBeenCalledWith(getRequest, '*')
  })

  it('given a delayed request, when a value arrives before it is due, then the topic does not ask', () => {
    createTopic(true)
    fromWindow(new TopicDataMessage(TopicMessageType.TopicNext, 'shake', 1, 'value'))

    vi.advanceTimersByTime(100)

    expect(postToWindow).not.toHaveBeenCalled()
  })

  it('given a topic that does not request its value, when time passes, then it does not ask', () => {
    createTopic(false)

    vi.advanceTimersByTime(100)

    expect(postToWindow).not.toHaveBeenCalled()
  })
})

describe('Topic receiving a TopicResolve', () => {
  function publish() {
    const topic = createTopic()
    const resolved = vi.fn()
    void topic.publish('value').then(resolved)
    const [[value]] = postToWindow.mock.calls
    return { topic, resolved, id: value.id }
  }

  it('given a pending publish, when no answer has arrived, then the promise stays pending', async () => {
    const { resolved } = publish()

    await vi.advanceTimersByTimeAsync(0)

    expect(resolved).not.toHaveBeenCalled()
  })

  it('given a pending publish, when its answer arrives, then the promise resolves and the answer goes no further', async () => {
    const { resolved, id } = publish()
    window.addEventListener('message', laterListener)

    fromWindow(resolve(id))
    await vi.advanceTimersByTimeAsync(0)

    expect(resolved).toHaveBeenCalledTimes(1)
    expect(laterListener).not.toHaveBeenCalled()
  })

  it('given a pending publish, when the answer for another id arrives, then the promise stays pending', async () => {
    const { resolved, id } = publish()
    window.addEventListener('message', laterListener)

    fromWindow(resolve(id + 1000))
    await vi.advanceTimersByTimeAsync(0)

    expect(resolved).not.toHaveBeenCalled()
    expect(laterListener).toHaveBeenCalledTimes(1)
  })

  it('given an answered publish, when the same answer arrives again, then it is left to other listeners', () => {
    const { id } = publish()
    fromWindow(resolve(id))
    window.addEventListener('message', laterListener)

    fromWindow(resolve(id))

    expect(laterListener).toHaveBeenCalledTimes(1)
  })

  it('given a malformed answer, when it arrives, then it is left to other listeners and raises no error', () => {
    createTopic()
    window.addEventListener('message', laterListener)
    window.addEventListener('error', onError)

    // Outside the typed contract: another application can send any id, here the name of an inherited member
    fromWindow({ type: TopicMessageType.TopicResolve, name: 'shake', version: 1, resolveId: 'valueOf' })

    expect(laterListener).toHaveBeenCalledTimes(1)
    expect(onError).not.toHaveBeenCalled()
  })
})
