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

describe('DynamicTranslationService cache entries', () => {
  const listeners: DynamicTranslationsTopic[] = []
  let service: DynamicTranslationService

  function request(contexts: TranslationContext[], locale = 'en') {
    const results: unknown[] = []
    service.getTranslations(locale, contexts).subscribe((result) => results.push(result))
    return results
  }

  function cache(translations: DynamicTranslationsCache[string]) {
    getDynamicTranslationsCache()['en'] = translations
  }

  function listen() {
    const messages: DynamicTranslationsMessage[] = []
    const topic = new DynamicTranslationsTopic()
    listeners.push(topic)
    topic.subscribe((message) => messages.push(message))
    return { messages, answer: () => topic.publish(received) }
  }

  beforeEach(() => {
    // Holds the translations cache.
    vi.stubGlobal('@onecx/integration-interface', {})
    vi.stubGlobal('onecx-shell-capabilities', undefined)
    setShellCapabilities([ShellCapability.DYNAMIC_TRANSLATIONS_TOPIC])
    service = new DynamicTranslationService()
  })

  afterEach(() => {
    // Only present if a guard against prototype pollution failed.
    Reflect.deleteProperty(Object.prototype, '1.0.0')
    service?.destroy()
    listeners.splice(0).forEach((topic) => topic.destroy())
    vi.unstubAllGlobals()
  })

  it('given cached contexts, when requested, then their translations are emitted at once', () => {
    cache({ app: { undefined: value }, other: { undefined: { bye: 'Bye' } } })

    const results = request([{ name: 'app' }, { name: 'other' }])

    expect(results).toStrictEqual([{ app: value, other: { bye: 'Bye' } }])
  })

  it('given a context cached as null, when requested with a cached one, then only the latter is emitted', () => {
    cache({ app: { undefined: value }, none: { undefined: null } })

    const results = request([{ name: 'app' }, { name: 'none' }])

    expect(results).toStrictEqual([{ app: value }])
  })

  it('given a context cached as null, when requested, then it is not asked for again', async () => {
    cache({ none: { undefined: null } })
    const shell = listen()

    request([{ name: 'none' }])
    await shell.answer()

    await vi.waitFor(() => expect(shell.messages).toContainEqual(received))
    expect(shell.messages).toEqual([received])
  })

  it('given an older version cached as null, when a range matches both, then the newer translations are used', () => {
    cache({ app: { '1.0.0': null, '1.1.0': value } })

    const results = request([{ name: 'app', version: '^1.0.0' }])

    expect(results).toStrictEqual([{ 'app@^1.0.0': value }])
  })

  it('given the newest version in the range cached as null, when requested, then the context is left out', () => {
    cache({ app: { '1.0.0': value, '1.1.0': null } })

    const results = request([{ name: 'app', version: '^1.0.0' }])

    expect(results).toStrictEqual([{}])
  })

  it('given only null versions in the range, when requested, then the context is left out', () => {
    cache({ app: { '1.0.0': null, '1.1.0': null } })

    const results = request([{ name: 'app', version: '^1.0.0' }])

    expect(results).toStrictEqual([{}])
  })

  it.each(['3.0.0', 'some-unknown-version'])(
    'given one version without translations, when the unmatched version "%s" is requested, then it is left out',
    (version) => {
      cache({ app: { '1.0.0': null, '2.0.0': value } })

      const results = request([{ name: 'app', version }])

      expect(results).toEqual([{}])
    }
  )

  it('given a context without translations and a pending one, when answered, then it completes without it', async () => {
    cache({ none: { '1.0.0': null } })
    const shell = listen()
    const results = request([{ name: 'none', version: '2.0.0' }, { name: 'app' }])
    getDynamicTranslationsCache()['en']['app'] = { undefined: value }

    await shell.answer()

    await vi.waitFor(() => expect(results).toStrictEqual([{ app: value }]))
  })

  it('given a context without any version, when requested without version, then it is asked for', async () => {
    cache({ app: {} })
    const shell = listen()

    request([{ name: 'app' }])

    await vi.waitFor(() => expect(shell.messages).toHaveLength(1))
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

  it('given a shell without dynamic translations, when an unsafe context is requested, then it has no record', () => {
    setShellCapabilities([])

    const results = request([{ name: 'common' }, { name: '__proto__', version: '1.0.0' }])

    expect(results).toStrictEqual([{ common: {} }])
  })

  it.each(unsafeKeys)('given the locale "%s", when requested, then the record is empty and not cached', (locale) => {
    const results = request([{ name: 'app' }], locale)

    expect(results).toEqual([{ app: {} }])
    expect(getDynamicTranslationsCache()).toStrictEqual({})
  })
})
