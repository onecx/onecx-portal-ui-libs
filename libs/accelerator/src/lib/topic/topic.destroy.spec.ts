/**
 * @vitest-environment jsdom
 */

import { Topic } from './topic'
import { TopicDataMessage } from './topic-data-message'
import { TopicMessageType } from './topic-message-type'
import { BroadcastChannelMock } from './mocks/broadcast-channel.mock'
import { acceleratorState } from '../declarations'

Reflect.set(globalThis, 'BroadcastChannel', BroadcastChannelMock)

function useStartupWindow(): void {
  const state = acceleratorState['@onecx/accelerator'].topic
  const original = { initDate: state.initDate, useBroadcastChannel: state.useBroadcastChannel }

  beforeEach(() => {
    vi.useFakeTimers()
    state.initDate = Date.now()
  })

  afterEach(() => {
    Object.assign(state, original)
    BroadcastChannelMock.listeners = {}
    vi.useRealTimers()
    vi.restoreAllMocks()
  })
}

describe('Topic destroy in window mode', () => {
  useStartupWindow()

  beforeEach(() => {
    acceleratorState['@onecx/accelerator'].topic.useBroadcastChannel = false
  })

  it('given a topic created shortly after init when it is destroyed then no message is posted', () => {
    const postMessage = vi.spyOn(window, 'postMessage').mockImplementation(() => undefined)

    new Topic<string>('destroyed', 1).destroy()
    vi.advanceTimersByTime(100)

    expect(postMessage).not.toHaveBeenCalled()
  })

  it('given a topic created shortly after init when 100 ms pass then it posts a TopicGet', () => {
    const postMessage = vi.spyOn(window, 'postMessage').mockImplementation(() => undefined)
    const topic = new Topic<string>('alive', 1)

    vi.advanceTimersByTime(100)

    expect(postMessage).toHaveBeenCalledWith(expect.objectContaining({ type: TopicMessageType.TopicGet }), '*')
    topic.destroy()
  })

  it('given a destroyed topic when a window message arrives then it receives no value', () => {
    const topic = new Topic<string>('deaf', 1, false)
    const values: string[] = []
    topic.subscribe((value) => values.push(value))
    const message = new TopicDataMessage(TopicMessageType.TopicNext, 'deaf', 1, 'late')

    topic.destroy()
    window.dispatchEvent(new MessageEvent('message', { data: message }))

    expect(values).toEqual([])
  })
})

describe('Topic destroy in BroadcastChannel mode', () => {
  useStartupWindow()

  beforeEach(() => {
    acceleratorState['@onecx/accelerator'].topic.useBroadcastChannel = true
  })

  it('given a topic created shortly after init when it is destroyed then no TopicGet is posted on a channel', () => {
    const postMessage = vi.spyOn(BroadcastChannelMock.prototype, 'postMessage')

    new Topic<string>('destroyed', 1).destroy()
    vi.advanceTimersByTime(100)

    expect(postMessage).not.toHaveBeenCalled()
  })
})
