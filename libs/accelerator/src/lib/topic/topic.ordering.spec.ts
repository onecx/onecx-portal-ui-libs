/**
 * @vitest-environment jsdom
 */
import { acceleratorState } from '../declarations'
import { Topic } from './topic'
import { TopicMessageType } from './topic-message-type'

const state = acceleratorState['@onecx/accelerator'].topic
const originalState = { ...state }
const topics: Topic<string>[] = []

// A TopicNext as another library sends it; older libraries send no id
function arrive(data: string, timestamp: number, id?: number, name = 'order', version = 1): void {
  const message = { type: TopicMessageType.TopicNext, name, version, data, timestamp, id }
  window.dispatchEvent(new MessageEvent('message', { data: message }))
}

function received(): string[] {
  const values: string[] = []
  const topic = new Topic<string>('order', 1, false)
  topic.subscribe((value) => values.push(value))
  topics.push(topic)
  return values
}

beforeEach(() => {
  state.useBroadcastChannel = false
})

afterEach(() => {
  topics.splice(0).forEach((topic) => topic.destroy())
  Object.assign(state, originalState)
})

describe('Topic ordering of values', () => {
  it.each([
    ['a later timestamp', 2, 11],
    ['a later timestamp and a smaller id', 2, 9],
    ['a greater id and the same timestamp', 1, 11],
    ['a greater id and an earlier timestamp', 0, 11],
    ['a later timestamp and no id', 2, undefined],
  ])('given a value, when a message with %s arrives, then it replaces the value', (_, timestamp, id) => {
    const values = received()
    arrive('first', 1, 10)

    arrive('second', timestamp, id)

    expect(values).toEqual(['first', 'second'])
  })

  it.each([
    ['an earlier timestamp and a smaller id', 1, 9],
    ['the same timestamp and a smaller id', 2, 9],
    ['the same timestamp and the same id', 2, 10],
    ['the same timestamp and no id', 2, undefined],
    ['an earlier timestamp and no id', 1, undefined],
  ])('given a value, when a message with %s arrives, then it is ignored', (_, timestamp, id) => {
    const values = received()
    arrive('first', 2, 10)

    arrive('second', timestamp, id)
    arrive('third', 3, 11)

    expect(values).toEqual(['first', 'third'])
  })

  it.each([
    ['a later timestamp', 2, 11, ['first', 'second']],
    ['a later timestamp and no id', 2, undefined, ['first', 'second']],
  ])(
    'given a value of an older library, when a message with %s arrives, then it is applied',
    (_, timestamp, id, expected) => {
      const values = received()
      arrive('first', 1)

      arrive('second', timestamp, id)

      expect(values).toEqual(expected)
    }
  )

  it('given a value of an older library, when a message with an id and the same timestamp arrives, then it is ignored', () => {
    const values = received()
    arrive('first', 1)

    arrive('second', 1, 5)
    arrive('third', 2)

    expect(values).toEqual(['first', 'third'])
  })

  it('given a value without an id, when a message without an id and the same timestamp arrives, then it is ignored', () => {
    const values = received()
    arrive('first', 1)

    arrive('second', 1)
    arrive('third', 2)

    expect(values).toEqual(['first', 'third'])
  })

  it('given a value, when a message of another name or version arrives, then it is ignored', () => {
    const values = received()
    arrive('first', 1, 1)

    arrive('other name', 2, 2, 'another')
    arrive('other version', 3, 3, 'order', 2)
    arrive('second', 4, 4)

    expect(values).toEqual(['first', 'second'])
  })
})
