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
import {
  DynamicTranslationsCache,
  DynamicTranslationService,
  getDynamicTranslationsCache,
  TranslationContext,
} from './dynamic-translation.service'

const received: DynamicTranslationsMessage = { type: DynamicTranslationsMessageType.RECEIVED }
const requested = (locale: string, contexts: TranslationContext[]) => ({
  type: DynamicTranslationsMessageType.REQUESTED,
  locale,
  contexts,
})
const common = { name: 'common', version: undefined }
const app = { name: 'app', version: '1.0.0' }
const hello = { common: { undefined: { hello: 'Hello' } } }
const title = { app: { '1.0.0': { title: 'App' } } }

describe('DynamicTranslationService requesting translations', () => {
  const topics: DynamicTranslationsTopic[] = []
  let service: DynamicTranslationService
  let messages: DynamicTranslationsMessage[]

  function createTopic() {
    const topic = new DynamicTranslationsTopic()
    topics.push(topic)
    return topic
  }

  function request(locale: string, contexts: TranslationContext[]) {
    const results: unknown[] = []
    service.getTranslations(locale, contexts).subscribe((result) => results.push(result))
    return results
  }

  async function receiveTranslations(locale: string, translations: DynamicTranslationsCache[string]) {
    const cache = getDynamicTranslationsCache()
    cache[locale] = { ...cache[locale], ...translations }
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
    service.destroy()
    topics.splice(0).forEach((topic) => topic.destroy())
    vi.unstubAllGlobals()
  })

  it('given uncached contexts, when requested, then the shell is asked for their names and versions only', async () => {
    const results = request('en', [{ name: 'common' }, Object.assign({ source: 'extra' }, app)])

    await vi.waitFor(() => expect(messages).toStrictEqual([requested('en', [common, app])]))
    expect(results).toEqual([])
  })

  it('given a waiting request, when the translations are received, then they are emitted once', async () => {
    const results = request('en', [common, app])

    await receiveTranslations('en', { ...hello, ...title })
    await receiveTranslations('en', {})

    await vi.waitFor(() => expect(messages).toHaveLength(3))
    expect(results).toEqual([{ common: { hello: 'Hello' }, 'app@1.0.0': { title: 'App' } }])
  })

  it('given one cached context, when two are requested, then only the missing one is asked for', async () => {
    getDynamicTranslationsCache()['en'] = { ...hello }
    const results = request('en', [common, app])

    await receiveTranslations('en', title)

    await vi.waitFor(() => expect(results).toEqual([{ common: { hello: 'Hello' }, 'app@1.0.0': { title: 'App' } }]))
    expect(messages).toStrictEqual([requested('en', [app]), received])
  })

  it('given a context requested before, when requested again, then it waits without asking again', async () => {
    request('en', [app])
    const results = request('en', [app])

    await receiveTranslations('en', title)

    await vi.waitFor(() => expect(results).toEqual([{ 'app@1.0.0': { title: 'App' } }]))
    expect(messages).toStrictEqual([requested('en', [app]), received])
  })

  it('given two pending contexts, when only one was received, then the result waits for the other', async () => {
    const results = request('en', [common, app])

    await receiveTranslations('en', hello)
    await vi.waitFor(() => expect(messages).toHaveLength(2))
    const early = [...results]
    await receiveTranslations('en', title)

    await vi.waitFor(() => expect(results).toHaveLength(1))
    expect(early).toEqual([])
  })

  it('given a waiting request, when another kind of message arrives, then it is ignored', async () => {
    const results = request('en', [app])
    getDynamicTranslationsCache()['en'] = { ...title }

    await createTopic().publish({ type: DynamicTranslationsMessageType.REQUESTED, locale: 'en', contexts: [] })
    await vi.waitFor(() => expect(messages).toHaveLength(2))
    const early = [...results]
    await createTopic().publish(received)

    await vi.waitFor(() => expect(results).toHaveLength(1))
    expect(early).toEqual([])
  })

  it('given a context cached for another locale, when requested, then it is asked for in this locale', async () => {
    getDynamicTranslationsCache()['en'] = { ...hello }
    const english = request('en', [common])
    const german = request('de', [common])

    await receiveTranslations('de', { common: { undefined: { hello: 'Hallo' } } })

    await vi.waitFor(() => expect(german).toEqual([{ common: { hello: 'Hallo' } }]))
    expect(english).toEqual([{ common: { hello: 'Hello' } }])
    expect(messages[0]).toStrictEqual(requested('de', [common]))
  })

  it('given a destroyed service, when translations are received, then the waiting request stays open', async () => {
    const results = request('en', [app])

    service.destroy()
    await receiveTranslations('en', title)

    await vi.waitFor(() => expect(messages).toContainEqual(received))
    expect(results).toEqual([])
  })
})
