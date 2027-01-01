/**
 * @vitest-environment jsdom
 */
import { ShellCapability } from '../models/shell-capability.model'
import { setShellCapabilities } from '../utils/shell-capability.utils'
import { getDynamicTranslationsCache } from './dynamic-translation.service'
import { createServiceHarness, received } from './dynamic-translation.service.test-helpers'

const value = { title: 'App' }

describe('DynamicTranslationService cache matching', () => {
  let harness: ReturnType<typeof createServiceHarness>

  beforeEach(() => {
    // Holds the translations cache.
    vi.stubGlobal('@onecx/integration-interface', {})
    vi.stubGlobal('onecx-shell-capabilities', undefined)
    setShellCapabilities([ShellCapability.DYNAMIC_TRANSLATIONS_TOPIC])
    harness = createServiceHarness()
  })

  afterEach(() => {
    harness?.destroy()
    vi.unstubAllGlobals()
  })

  it('given a topic was set, when the topic is read, then it is the set topic', () => {
    const own = harness.createTopic()

    harness.service.dynamicTranslationsTopic$ = own

    expect(harness.service.dynamicTranslationsTopic$).toBe(own)
  })

  it('given a new locale, when nothing is requested for it, then the cache has an entry for it', () => {
    harness.request([], 'fr')

    expect(getDynamicTranslationsCache()).toStrictEqual({ fr: {} })
  })

  it('given an uncached context without version, when requested, then it is marked as unversioned', () => {
    harness.request([{ name: 'app' }])

    expect(getDynamicTranslationsCache()).toStrictEqual({ en: { app: { undefined: undefined } } })
  })

  it.each([
    [undefined, 'app'],
    ['undefined', 'app@undefined'],
  ])('given a cached version, when version %s is requested, then it is used', (version, key) => {
    harness.cache({ app: { '1.0.0': value } })

    const results = harness.request([{ name: 'app', version }])

    expect(results).toEqual([{ [key]: value }])
  })

  it('given only a prerelease in the range, when requested, then it is used', () => {
    harness.cache({ app: { '1.1.0-rc.1': value } })

    const results = harness.request([{ name: 'app', version: '^1.0.0' }])

    expect(results).toEqual([{ 'app@^1.0.0': value }])
  })

  it('given a pending version range, when an answer lacks it, then the result waits for a match', async () => {
    const results = harness.request([{ name: 'app', version: '^1.0.0' }])

    await harness.createTopic().publish(received)
    await vi.waitFor(() => expect(harness.messages).toHaveLength(2))
    getDynamicTranslationsCache()['en']['app']['1.2.0'] = value
    await harness.createTopic().publish(received)

    await vi.waitFor(() => expect(results).toEqual([{ 'app@^1.0.0': value }]))
  })

  // Models a publisher outside the typed contract: the cache is shared with other apps, which can reset it.
  it('given a pending request, when the cache was reset before an answer, then the result keeps waiting', async () => {
    const results = harness.request([{ name: 'app' }])
    delete getDynamicTranslationsCache()['en']

    await harness.createTopic().publish(received)
    await vi.waitFor(() => expect(harness.messages).toHaveLength(2))
    harness.cache({ app: { undefined: value } })
    await harness.createTopic().publish(received)

    await vi.waitFor(() => expect(results).toEqual([{ app: value }]))
  })
})
