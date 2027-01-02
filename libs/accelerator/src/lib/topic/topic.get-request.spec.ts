/**
 * @vitest-environment jsdom
 */
import { acceleratorState } from '../declarations'
import { Topic } from './topic'
import { TopicDataMessage } from './topic-data-message'
import { TopicMessage } from './topic-message'
import { TopicMessageType } from './topic-message-type'

const deliver = (data: TopicMessage) => window.dispatchEvent(new MessageEvent('message', { data }))
const request = (name: string, version: number) => deliver(new TopicMessage(TopicMessageType.TopicGet, name, version))

describe('Topic receiving a TopicGet through the window', () => {
  const state = acceleratorState['@onecx/accelerator'].topic
  const originalMode = state.useBroadcastChannel
  const published = new TopicDataMessage(TopicMessageType.TopicNext, 'asked', 1, 'value')
  let topic: Topic<string>
  let postMessage: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    state.useBroadcastChannel = false
    postMessage = vi.spyOn(window, 'postMessage').mockImplementation(() => undefined)
    topic = new Topic<string>('asked', 1, false)
    deliver(published)
  })

  afterEach(() => {
    topic.destroy()
    state.useBroadcastChannel = originalMode
    vi.restoreAllMocks()
  })

  it('given a value, when it is requested for this topic, then the value is sent again', () => {
    request('asked', 1)

    expect(postMessage).toHaveBeenCalledWith(published, '*')
  })

  it('given a value, when another topic name is requested, then nothing is sent', () => {
    request('other', 1)

    expect(postMessage).not.toHaveBeenCalled()
  })

  it('given a value, when another topic version is requested, then nothing is sent', () => {
    request('asked', 2)

    expect(postMessage).not.toHaveBeenCalled()
  })
})
