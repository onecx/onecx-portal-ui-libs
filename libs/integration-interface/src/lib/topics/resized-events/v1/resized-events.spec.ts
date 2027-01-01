/**
 * The test environment that will be used for testing.
 * The default environment in Vitest is a Node.js environment.
 * If you are building a web app, you can use a browser-like environment through jsdom instead.
 *
 * @vitest-environment jsdom
 */

import { ensureProperty } from '@onecx/accelerator'
import { ResizedEventType } from './resized-event-type'
import { ResizedEventsTopic } from './resized-events.topic'
import { RequestedEventsChangedEvent } from './resized-update-requested-type'
import { SlotGroupResizedEvent } from './slot-groups-resized-type'
import { SlotResizedEvent } from './slots-resized-type'
import { TopicResizedEventType } from './topic-resized-event-type'

// Vitest keeps Node's BroadcastChannel: with it, topics skip the replaced window.postMessage.
Reflect.deleteProperty(globalThis, 'BroadcastChannel')

describe('ResizedEventsTopic', () => {
  const origAddEventListener = window.addEventListener
  const origPostMessage = window.postMessage

  let listeners: any[] = []
  window.addEventListener = (_type: any, listener: any) => {
    listeners.push(listener)
  }

  window.removeEventListener = (_type: any, listener: any) => {
    listeners = listeners.filter((l) => l !== listener)
  }

  window.postMessage = (m: any) => {
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    listeners.forEach((l) => l({ data: m, stopImmediatePropagation: () => {}, stopPropagation: () => {} }))
  }

  const mutationObserverMock = vi.fn(function MutationObserver(this: any, callback: any) {
    this.observe = vi.fn()
    this.disconnect = vi.fn()
    this.trigger = (mockedMutationsList: any) => {
      callback(mockedMutationsList, this)
    }
    return this
  })
  global.MutationObserver = mutationObserverMock

  afterAll(() => {
    window.addEventListener = origAddEventListener
    window.postMessage = origPostMessage
  })

  let topicValues: TopicResizedEventType[]

  const topics: ResizedEventsTopic[] = []
  let resizedEventsTopic: ResizedEventsTopic

  function createTopic() {
    const topic = new ResizedEventsTopic()
    topics.push(topic)
    return topic
  }

  const { topic: topicState } = ensureProperty(
    globalThis as object,
    ['@onecx/accelerator', 'topic', 'initDate'],
    Date.now()
  )['@onecx/accelerator']
  const originalInitDate = topicState.initDate

  beforeEach(() => {
    topicState.initDate = Date.now() - 1000000

    vi.restoreAllMocks()
    vi.stubGlobal('@onecx/integration-interface', undefined)
    listeners = []
    topicValues = []

    resizedEventsTopic = createTopic()
    resizedEventsTopic.subscribe((value) => {
      topicValues.push(value)
    })
  })

  afterEach(() => {
    topics.splice(0).forEach((topic) => topic.destroy())
    vi.unstubAllGlobals()
    topicState.initDate = originalInitDate
    vi.restoreAllMocks()
  })

  it('given a subscriber, when slot group events are requested, then it receives the changed request', () => {
    ResizedEventsTopic.requestEvent(ResizedEventType.SLOT_GROUP_RESIZED, 'test-group')

    expect(topicValues).toEqual([
      {
        type: ResizedEventType.REQUESTED_EVENTS_CHANGED,
        payload: { type: ResizedEventType.SLOT_GROUP_RESIZED, name: 'test-group' },
      },
    ])
  })

  it('should request resized event for an entity', () => {
    ResizedEventsTopic.requestEvent(ResizedEventType.SLOT_RESIZED, 'test-slot')

    expect(window['@onecx/integration-interface']?.['resizedEvents']?.[ResizedEventType.SLOT_RESIZED]).toContain(
      'test-slot'
    )
    expect(topicValues).toHaveLength(1)
    const value = topicValues[0] as RequestedEventsChangedEvent
    expect(value.type).toBe(ResizedEventType.REQUESTED_EVENTS_CHANGED)
    expect(value.payload.type).toBe(ResizedEventType.SLOT_RESIZED)
    expect(value.payload.name).toBe('test-slot')
  })

  it('should publish if not slot group or slot resized event', async () => {
    const event: TopicResizedEventType = {
      type: ResizedEventType.REQUESTED_EVENTS_CHANGED,
      payload: {
        type: ResizedEventType.SLOT_RESIZED,
        name: 'test-slot',
      },
    }

    await resizedEventsTopic.publish(event)

    expect(topicValues).toHaveLength(1)
    expect(topicValues[0]).toBe(event)
  })

  it('given an earlier published event, when a topic is created later, then it receives only newer events', async () => {
    const changed = (name: string): TopicResizedEventType => ({
      type: ResizedEventType.REQUESTED_EVENTS_CHANGED,
      payload: { type: ResizedEventType.SLOT_RESIZED, name },
    })
    await resizedEventsTopic.publish(changed('old'))
    const received: TopicResizedEventType[] = []
    createTopic().subscribe((event) => received.push(event))

    await resizedEventsTopic.publish(changed('new'))

    expect(received).toEqual([changed('new')])
  })

  describe('SlotResizedEvent', () => {
    it('should publish if someone requested slot resized event for the entity', async () => {
      ResizedEventsTopic.requestEvent(ResizedEventType.SLOT_RESIZED, 'test-slot')

      expect(topicValues).toHaveLength(1) // from the requestEvent call
      topicValues = [] // reset for easier testing

      const event: SlotResizedEvent = {
        type: ResizedEventType.SLOT_RESIZED,
        payload: {
          slotName: 'test-slot',
          slotDetails: {
            width: 100,
            height: 200,
          },
        },
      }

      await resizedEventsTopic.publish(event)

      expect(topicValues).toHaveLength(1)
      expect(topicValues[0]).toBe(event)
    })

    it('should not publish if no one requested slot resized event for the entity', async () => {
      const event: SlotResizedEvent = {
        type: ResizedEventType.SLOT_RESIZED,
        payload: {
          slotName: 'unrequested-slot',
          slotDetails: {
            width: 100,
            height: 200,
          },
        },
      }

      await resizedEventsTopic.publish(event)

      expect(topicValues).toHaveLength(0)
    })
  })

  describe('SlotGroupResizedEvent', () => {
    it('should publish if someone requested slot group resized event for the entity', async () => {
      ResizedEventsTopic.requestEvent(ResizedEventType.SLOT_GROUP_RESIZED, 'test-slot-group')

      expect(topicValues).toHaveLength(1) // from the requestEvent call
      topicValues = [] // reset for easier testing

      const event: SlotGroupResizedEvent = {
        type: ResizedEventType.SLOT_GROUP_RESIZED,
        payload: {
          slotGroupName: 'test-slot-group',
          slotGroupDetails: {
            width: 100,
            height: 200,
          },
        },
      }

      await resizedEventsTopic.publish(event)

      expect(topicValues).toHaveLength(1)
      expect(topicValues[0]).toBe(event)
    })

    it('should not publish if no one requested slot group resized event for the entity', async () => {
      const event: SlotGroupResizedEvent = {
        type: ResizedEventType.SLOT_GROUP_RESIZED,
        payload: {
          slotGroupName: 'unrequested-slot-group',
          slotGroupDetails: {
            width: 100,
            height: 200,
          },
        },
      }

      await resizedEventsTopic.publish(event)

      expect(topicValues).toHaveLength(0)
    })
  })
})
