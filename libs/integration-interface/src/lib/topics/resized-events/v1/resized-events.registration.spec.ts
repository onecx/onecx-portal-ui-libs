/**
 * @vitest-environment jsdom
 */
import { ResizedEventType } from './resized-event-type'
import { ResizedEventsTopic } from './resized-events.topic'
import { SlotResizedEvent } from './slots-resized-type'
import { TopicResizedEventType } from './topic-resized-event-type'

describe('ResizedEventsTopic registration', () => {
  let topic: ResizedEventsTopic | undefined

  beforeEach(() => {
    vi.stubGlobal('@onecx/integration-interface', undefined)
  })

  afterEach(() => {
    topic?.destroy()
    vi.unstubAllGlobals()
  })

  it('given a request before any topic exists, when a later topic publishes that slot, then it is delivered', async () => {
    const event: SlotResizedEvent = {
      type: ResizedEventType.SLOT_RESIZED,
      payload: { slotName: 'early-slot', slotDetails: { width: 100, height: 200 } },
    }
    const received: TopicResizedEventType[] = []
    ResizedEventsTopic.requestEvent(ResizedEventType.SLOT_RESIZED, 'early-slot')
    topic = new ResizedEventsTopic()
    topic.subscribe((value) => received.push(value))

    await topic.publish(event)

    await vi.waitFor(() => expect(received).toContainEqual(event))
  })
})
