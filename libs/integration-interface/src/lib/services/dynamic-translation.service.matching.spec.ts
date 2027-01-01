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
const value = { title: 'App' }
const unsafeKeys = ['__proto__', 'prototype', 'constructor']

// Models a caller outside the typed contract: the name changes after the first check.
function turningInto(name: string) {
  let reads = 0
  return {
    get name() {
      return reads++ ? name : 'app'
    },
    version: '1.0.0',
  }
}

describe('DynamicTranslationService cache matching', () => {
  const topics: DynamicTranslationsTopic[] = []
  let service: DynamicTranslationService
  let messages: DynamicTranslationsMessage[]

  function createTopic() {
    const topic = new DynamicTranslationsTopic()
    topics.push(topic)
    return topic
  }

  function request(contexts: TranslationContext[], locale = 'en') {
    const results: unknown[] = []
    service.getTranslations(locale, contexts).subscribe((result) => results.push(result))
    return results
  }

  function cache(translations: DynamicTranslationsCache[string]) {
    getDynamicTranslationsCache()['en'] = translations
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
    // Only present if a guard against prototype pollution failed.
    Reflect.deleteProperty(Object.prototype, '1.0.0')
    service.destroy()
    topics.splice(0).forEach((topic) => topic.destroy())
    vi.unstubAllGlobals()
  })

  it('given a topic was set, when the topic is read, then it is the set topic', () => {
    const own = createTopic()

    service.dynamicTranslationsTopic$ = own

    expect(service.dynamicTranslationsTopic$).toBe(own)
  })

  it('given a new locale, when nothing is requested for it, then the cache has an entry for it', () => {
    request([], 'fr')

    expect(getDynamicTranslationsCache()).toStrictEqual({ fr: {} })
  })

  it('given an uncached context without version, when requested, then it is marked as unversioned', () => {
    request([{ name: 'app' }])

    expect(getDynamicTranslationsCache()).toStrictEqual({ en: { app: { undefined: undefined } } })
  })

  it.each([
    [undefined, 'app'],
    ['undefined', 'app@undefined'],
  ])('given a cached version, when version %s is requested, then it is used', (version, key) => {
    cache({ app: { '1.0.0': value } })

    const results = request([{ name: 'app', version }])

    expect(results).toEqual([{ [key]: value }])
  })

  it('given a context without any version, when requested without version, then it is asked for', async () => {
    cache({ app: {} })

    request([{ name: 'app' }])

    await vi.waitFor(() => expect(messages).toHaveLength(1))
  })

  it('given only a prerelease in the range, when requested, then it is used', () => {
    cache({ app: { '1.1.0-rc.1': value } })

    const results = request([{ name: 'app', version: '^1.0.0' }])

    expect(results).toEqual([{ 'app@^1.0.0': value }])
  })

  it('given one version without translations, when an unmatched version is requested, then it is left out', () => {
    cache({ app: { '1.0.0': null, '2.0.0': value } })

    const results = request([{ name: 'app', version: '3.0.0' }])

    expect(results).toEqual([{}])
  })

  it('given a pending version range, when an answer lacks it, then the result waits for a match', async () => {
    const results = request([{ name: 'app', version: '^1.0.0' }])

    await createTopic().publish(received)
    await vi.waitFor(() => expect(messages).toHaveLength(2))
    getDynamicTranslationsCache()['en']['app']['1.2.0'] = value
    await createTopic().publish(received)

    await vi.waitFor(() => expect(results).toEqual([{ 'app@^1.0.0': value }]))
  })

  it('given a context without translations and a pending one, when answered, then it completes without it', async () => {
    cache({ none: { '1.0.0': null } })
    const results = request([{ name: 'none', version: '2.0.0' }, { name: 'app' }])
    getDynamicTranslationsCache()['en']['app'] = { undefined: value }

    await createTopic().publish(received)

    await vi.waitFor(() => expect(results).toEqual([{ app: value }]))
  })

  // Models a publisher outside the typed contract: the cache is shared with other apps, which can reset it.
  it('given a pending request, when the cache was reset before an answer, then the result keeps waiting', async () => {
    const results = request([{ name: 'app' }])
    delete getDynamicTranslationsCache()['en']

    await createTopic().publish(received)
    await vi.waitFor(() => expect(messages).toHaveLength(2))
    cache({ app: { undefined: value } })
    await createTopic().publish(received)

    await vi.waitFor(() => expect(results).toEqual([{ app: value }]))
  })

  it('given a name that turns into "__proto__", when requested, then the object prototype stays clean', () => {
    request([turningInto('__proto__')])

    expect(Object.hasOwn(Object.prototype, '1.0.0')).toBe(false)
  })

  it('given a name that turns into "constructor", when such an entry is cached, then it is not used', () => {
    cache({ constructor: { '1.0.0': value } })

    const results = request([turningInto('constructor')])

    expect(results).toEqual([])
  })

  it.each(unsafeKeys)('given the context name "%s", when requested, then the context is skipped', (name) => {
    const results = request([{ name }])

    expect(results).toEqual([{}])
  })

  it.each(unsafeKeys)('given the context version "%s", when requested, then the context is skipped', (version) => {
    const results = request([{ name: 'app', version }])

    expect(results).toEqual([{}])
    expect(getDynamicTranslationsCache()).toStrictEqual({ en: {} })
  })

  it.each(unsafeKeys)('given the locale "%s", when requested, then the record is empty and not cached', (locale) => {
    const results = request([{ name: 'app' }], locale)

    expect(results).toEqual([{ app: {} }])
    expect(getDynamicTranslationsCache()).toStrictEqual({})
  })
})
