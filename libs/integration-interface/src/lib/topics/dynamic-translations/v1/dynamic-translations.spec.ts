import { Topic } from '@onecx/accelerator'
import { DynamicTranslationsMessageType } from './dynamic-translations.model'
import { DynamicTranslationsMessage, DynamicTranslationsTopic } from './dynamic-translations.topic'

const requested: DynamicTranslationsMessage = {
  type: DynamicTranslationsMessageType.REQUESTED,
  locale: 'fr',
  contexts: [{ name: 'common', version: '1.0.0' }, { name: 'errors' }],
}
const received: DynamicTranslationsMessage = { type: DynamicTranslationsMessageType.RECEIVED }

const topics: Topic<DynamicTranslationsMessage>[] = []

function createTopic<T extends Topic<DynamicTranslationsMessage>>(topic: T): T {
  topics.push(topic)
  return topic
}

function collect(topic: Topic<DynamicTranslationsMessage>): DynamicTranslationsMessage[] {
  const values: DynamicTranslationsMessage[] = []
  topic.subscribe((value) => values.push(value))
  return values
}

describe('DynamicTranslationsTopic', () => {
  afterEach(() => {
    topics.splice(0).forEach((topic) => topic.destroy())
  })

  it.each([requested, received])(
    'given a subscriber, when a $type message is published, then it is received',
    async (message) => {
      const values = collect(createTopic(new DynamicTranslationsTopic()))

      await createTopic(new DynamicTranslationsTopic()).publish(message)

      await vi.waitFor(() => expect(values).toStrictEqual([message]))
    }
  )

  it('given a peer on the dynamicTranslations channel of version 1, when it publishes, then it is received', async () => {
    const values = collect(createTopic(new DynamicTranslationsTopic()))

    await createTopic(new Topic<DynamicTranslationsMessage>('dynamicTranslations', 1, false)).publish(requested)

    await vi.waitFor(() => expect(values).toStrictEqual([requested]))
  })

  it('given an earlier request, when a topic is created later, then the request is not replayed to it', async () => {
    const publisher = createTopic(new DynamicTranslationsTopic())
    const early = collect(createTopic(new DynamicTranslationsTopic()))
    await publisher.publish(requested)
    await vi.waitFor(() => expect(early).toStrictEqual([requested]))
    const late = collect(createTopic(new DynamicTranslationsTopic()))
    // A topic that asks for the current value does so up to 100 ms after its creation.
    await new Promise((resolve) => setTimeout(resolve, 200))

    await publisher.publish(received)

    await vi.waitFor(() => expect(late).toStrictEqual([received]))
  })
})
