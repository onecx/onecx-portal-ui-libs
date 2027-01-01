/**
 * @vitest-environment jsdom
 */
import { ShellCapability } from '../models/shell-capability.model'
import { setShellCapabilities } from '../utils/shell-capability.utils'
import { getDynamicTranslationsCache } from './dynamic-translation.service'
import { createServiceHarness, received } from './dynamic-translation.service.test-helpers'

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
  let harness: ReturnType<typeof createServiceHarness>

  beforeEach(() => {
    // Holds the translations cache.
    vi.stubGlobal('@onecx/integration-interface', {})
    vi.stubGlobal('onecx-shell-capabilities', undefined)
    setShellCapabilities([ShellCapability.DYNAMIC_TRANSLATIONS_TOPIC])
    harness = createServiceHarness()
  })

  afterEach(() => {
    // Only present if a guard against prototype pollution failed.
    Reflect.deleteProperty(Object.prototype, '1.0.0')
    harness?.destroy()
    vi.unstubAllGlobals()
  })

  it('given cached contexts, when requested, then their translations are emitted at once', () => {
    harness.cache({ app: { undefined: value }, other: { undefined: { bye: 'Bye' } } })

    const results = harness.request([{ name: 'app' }, { name: 'other' }])

    expect(results).toStrictEqual([{ app: value, other: { bye: 'Bye' } }])
  })

  it('given a context cached as null, when requested with a cached one, then only the latter is emitted', () => {
    harness.cache({ app: { undefined: value }, none: { undefined: null } })

    const results = harness.request([{ name: 'app' }, { name: 'none' }])

    expect(results).toStrictEqual([{ app: value }])
  })

  it('given a context cached as null, when requested, then it is not asked for again', async () => {
    harness.cache({ none: { undefined: null } })

    harness.request([{ name: 'none' }])
    await harness.createTopic().publish(received)

    await vi.waitFor(() => expect(harness.messages).toContainEqual(received))
    expect(harness.messages).toEqual([received])
  })

  it('given an older version cached as null, when a range matches both, then the newer translations are used', () => {
    harness.cache({ app: { '1.0.0': null, '1.1.0': value } })

    const results = harness.request([{ name: 'app', version: '^1.0.0' }])

    expect(results).toStrictEqual([{ 'app@^1.0.0': value }])
  })

  it('given only null versions in the range, when requested, then the context is left out', () => {
    harness.cache({ app: { '1.0.0': null, '1.1.0': null } })

    const results = harness.request([{ name: 'app', version: '^1.0.0' }])

    expect(results).toStrictEqual([{}])
  })

  it.each(['3.0.0', 'some-unknown-version'])(
    'given one version without translations, when the unmatched version "%s" is requested, then it is left out',
    (version) => {
      harness.cache({ app: { '1.0.0': null, '2.0.0': value } })

      const results = harness.request([{ name: 'app', version }])

      expect(results).toEqual([{}])
    }
  )

  it('given a context without translations and a pending one, when answered, then it completes without it', async () => {
    harness.cache({ none: { '1.0.0': null } })
    const results = harness.request([{ name: 'none', version: '2.0.0' }, { name: 'app' }])
    getDynamicTranslationsCache()['en']['app'] = { undefined: value }

    await harness.createTopic().publish(received)

    await vi.waitFor(() => expect(results).toStrictEqual([{ app: value }]))
  })

  it('given a context without any version, when requested without version, then it is asked for', async () => {
    harness.cache({ app: {} })

    harness.request([{ name: 'app' }])

    await vi.waitFor(() => expect(harness.messages).toHaveLength(1))
  })

  it('given a name that turns into "__proto__", when requested, then the object prototype stays clean', () => {
    harness.request([turningInto('__proto__')])

    expect(Object.hasOwn(Object.prototype, '1.0.0')).toBe(false)
  })

  it('given a name that turns into "constructor", when such an entry is cached, then it is not used', () => {
    harness.cache({ constructor: { '1.0.0': value } })

    const results = harness.request([turningInto('constructor')])

    expect(results).toEqual([])
  })

  it.each(unsafeKeys)('given the context name "%s", when requested, then the context is skipped', (name) => {
    const results = harness.request([{ name }])

    expect(results).toEqual([{}])
  })

  it.each(unsafeKeys)('given the context version "%s", when requested, then the context is skipped', (version) => {
    const results = harness.request([{ name: 'app', version }])

    expect(results).toEqual([{}])
    expect(getDynamicTranslationsCache()).toStrictEqual({ en: {} })
  })

  it('given a shell without dynamic translations, when an unsafe context is requested, then it has no record', () => {
    setShellCapabilities([])

    const results = harness.request([{ name: 'common' }, { name: '__proto__', version: '1.0.0' }])

    expect(results).toStrictEqual([{ common: {} }])
  })

  it.each(unsafeKeys)('given the locale "%s", when requested, then the record is empty and not cached', (locale) => {
    const results = harness.request([{ name: 'app' }], locale)

    expect(results).toEqual([{ app: {} }])
    expect(getDynamicTranslationsCache()).toStrictEqual({})
  })
})
