/**
 * @vitest-environment jsdom
 */
import { ShellCapability } from '../models/shell-capability.model'
import { DynamicTranslationsMessageType } from '../topics/dynamic-translations/v1/dynamic-translations.model'
import {
  DynamicTranslationsMessage,
  DynamicTranslationsTopic,
} from '../topics/dynamic-translations/v1/dynamic-translations.topic'
import { setShellCapabilities } from '../utils/shell-capability.utils'
import { DynamicTranslationService, getDynamicTranslationsCache } from './dynamic-translation.service'

const received: DynamicTranslationsMessage = { type: DynamicTranslationsMessageType.RECEIVED }
const valid = { from: 'valid' }
const broken = { from: 'broken' }
const unparseableRanges = [
  'invalid',
  '^not-a-version',
  '^abc.def.ghi',
  '>=invalid',
  '>invalid',
  '<=invalid',
  '<invalid',
  '~invalid',
]

describe('DynamicTranslationService invalid versions', () => {
  const topics: DynamicTranslationsTopic[] = []
  let service: DynamicTranslationService
  let messages: DynamicTranslationsMessage[]

  function createTopic() {
    const topic = new DynamicTranslationsTopic()
    topics.push(topic)
    return topic
  }

  function request(version: string) {
    const results: unknown[] = []
    service.getTranslations('en', [{ name: 'app', version }]).subscribe((result) => results.push(result))
    return results
  }

  async function receiveTranslations(version: string) {
    getDynamicTranslationsCache()['en']['app'][version] = valid
    await createTopic().publish(received)
  }

  beforeEach(() => {
    // Holds the translations cache.
    vi.stubGlobal('@onecx/integration-interface', {})
    vi.stubGlobal('onecx-shell-capabilities', undefined)
    setShellCapabilities([ShellCapability.DYNAMIC_TRANSLATIONS_TOPIC])
    service = new DynamicTranslationService()
    // Created first, so the service receives each message before the listener does.
    service.dynamicTranslationsTopic$ = createTopic()
    messages = []
    createTopic().subscribe((message) => messages.push(message))
  })

  afterEach(() => {
    service?.destroy()
    topics.splice(0).forEach((topic) => topic.destroy())
    vi.unstubAllGlobals()
  })

  it.each(['abc', 'x.y.z', '1.a.0', '2.invalid', 'not.valid.0', 'not-a-version', 'invalid-format', '1.0', '1.0.0.0'])(
    'given the cached version "%s" and a valid one, when a range is requested, then the valid one is used',
    (key) => {
      getDynamicTranslationsCache()['en'] = { app: { [key]: broken, '1.0.0': valid } }

      const results = request('^1.0.0')

      expect(results).toStrictEqual([{ 'app@^1.0.0': valid }])
    }
  )

  it('given only an unparsable cached version, when a range is requested, then it waits for an answer', async () => {
    getDynamicTranslationsCache()['en'] = { app: { 'not-a-version': broken } }
    const results = request('^1.0.0')

    await createTopic().publish(received)

    await vi.waitFor(() => expect(messages).toHaveLength(2))
    expect(results).toEqual([])
  })

  it('given only an unparsable cached version, when the range is answered, then the answer is used', async () => {
    getDynamicTranslationsCache()['en'] = { app: { 'not-a-version': broken } }
    const results = request('^1.0.0')

    await receiveTranslations('^1.0.0')

    await vi.waitFor(() => expect(results).toStrictEqual([{ 'app@^1.0.0': valid }]))
  })

  it.each(unparseableRanges)(
    'given the unparseable request "%s", when an answer lacks it, then the context stays unresolved',
    async (range) => {
      getDynamicTranslationsCache()['en'] = { app: { '1.0.0': broken } }
      const results = request(range)

      await createTopic().publish(received)

      await vi.waitFor(() => expect(messages).toHaveLength(2))
      expect(results).toEqual([])
    }
  )

  it.each(unparseableRanges)(
    'given the unparseable request "%s", when translations arrive for exactly it, then they are used',
    async (range) => {
      getDynamicTranslationsCache()['en'] = { app: { '1.0.0': broken } }
      const results = request(range)

      await receiveTranslations(range)

      await vi.waitFor(() => expect(results).toStrictEqual([{ [`app@${range}`]: valid }]))
    }
  )
})
