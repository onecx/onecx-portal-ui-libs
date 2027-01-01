/**
 * @vitest-environment jsdom
 */
import { ShellCapability } from '../models/shell-capability.model'
import { DynamicTranslationsMessageType } from '../topics/dynamic-translations/v1/dynamic-translations.model'
import { DynamicTranslationsTopic } from '../topics/dynamic-translations/v1/dynamic-translations.topic'
import { setShellCapabilities } from '../utils/shell-capability.utils'
import { DynamicTranslationService, getDynamicTranslationsCache } from './dynamic-translation.service'

const log = vi.hoisted(() => vi.fn())

vi.mock('../utils/logger.utils', () => ({
  createLogger: (name: string) => ({
    debug: (...args: unknown[]) => log(name, ...args),
  }),
}))

const app = { name: 'app', version: '^1.0.0' }
const exact = { name: 'app', version: '1.2.0' }
const none = { name: 'none', version: '2.0.0' }
const unsafe = { name: '__proto__', version: '1' }
let service: DynamicTranslationService
const logged = () => log.mock.calls.map(([, ...args]) => args)

function request(locale: string, contexts = [app]) {
  const results: unknown[] = []
  service.getTranslations(locale, contexts).subscribe((result) => results.push(result))
  return results
}

function cache(translations: Record<string, Record<string, Record<string, unknown> | null>>) {
  getDynamicTranslationsCache()['en'] = translations
}

describe('DynamicTranslationService debug log', () => {
  beforeEach(() => {
    // Holds the translations cache.
    vi.stubGlobal('@onecx/integration-interface', {})
    vi.stubGlobal('onecx-shell-capabilities', undefined)
    setShellCapabilities([ShellCapability.DYNAMIC_TRANSLATIONS_TOPIC])
    log.mockClear()
    service = new DynamicTranslationService()
  })

  afterEach(() => {
    service.destroy()
    vi.unstubAllGlobals()
  })

  it('given a request, when it is made, then it is logged under the service name', () => {
    request('en')

    expect(log).toHaveBeenCalledWith('DynamicTranslationService', 'getTranslations', { locale: 'en', contexts: [app] })
  })

  it('given only safe contexts, when requested, then no skip is logged', () => {
    request('en')

    expect(logged()).not.toContainEqual(['Skipping unsafe translation contexts', expect.anything()])
  })

  it.each([
    ['Skipping unsafe translation contexts', { locale: 'constructor', contexts: [app, unsafe] }],
    ['Skipping dynamic translation resolution for unsafe locale key', { locale: 'constructor' }],
  ])('given an unsafe context and locale, when requested, then "%s" is logged', (message, details) => {
    request('constructor', [app, unsafe])

    expect(logged()).toContainEqual([message, details])
  })

  it('given a shell without dynamic translations, when requested, then this is logged', () => {
    setShellCapabilities([])

    request('en')

    expect(logged()).toContainEqual(['Shell does not support dynamic translations, returning empty records'])
  })

  it.each([
    ['Context version match result', { context: app, cachedVersion: undefined }],
    ['Context missing in cache', { context: app }],
    ['Categorized contexts', { missing: [app], pending: [] }],
    ['Marking contexts as requested and publishing request', { missing: [app] }],
    ['Marking contexts as requested', { locale: 'en', contexts: [app] }],
    ['Marked context as requested', { locale: 'en', context: app }],
    ['Publishing translation request message', { message: { type: 'REQUESTED', locale: 'en', contexts: [app] } }],
    ['Waiting for translations', { missing: [app], pending: [] }],
    ['Starting to wait for translations', { locale: 'en', contexts: [app] }],
  ])('given an uncached context, when requested, then "%s" is logged', (message, details) => {
    request('en')

    expect(logged()).toContainEqual([message, details])
  })

  // Models a caller outside the typed contract: the name changes after the first check.
  it('given a name that turns unsafe, when requested, then marking it as requested is skipped and logged', () => {
    let reads = 0
    const context = {
      get name() {
        return reads++ ? '__proto__' : 'app'
      },
      version: '1.0.0',
    }

    request('en', [context])

    expect(logged()).toContainEqual([
      'Skipping unsafe context key while marking as requested',
      { locale: 'en', context },
    ])
  })

  it('given a context requested before, when requested again, then it is logged as pending', () => {
    request('en', [exact])

    request('en', [exact])

    expect(logged()).toContainEqual(['Context pending (requested but not received)', { context: exact }])
  })

  it.each([
    ['Exact version match found in cache', { requestedVersion: '1.2.0' }],
    ['Semantic version match found', { requestedVersion: '^1.0.0', matchedVersion: '1.2.0' }],
    ['Found null translations check result', { requestedVersion: '2.0.0' }],
    ['Context marked as null (no translations)', { context: none }],
    ['Skipping context (null)', { context: none }],
    ['Added context translations', { contextKey: 'app@1.2.0', translationKeys: ['a'] }],
    ['Collection complete', { complete: true, contextCount: 2 }],
    ['Collected translations', { translations: { 'app@1.2.0': { a: 'b' }, 'app@^1.0.0': { a: 'b' } } }],
  ])('given cached contexts, when requested, then "%s" is logged', (message, details) => {
    cache({ app: { '1.2.0': { a: 'b' } }, none: { '1.0.0': null } })

    request('en', [exact, app, none])

    expect(logged()).toContainEqual([message, details])
  })

  it('given only an unmatched version is cached, when requested, then the missing match is logged', () => {
    cache({ app: { '2.0.0': { a: 'b' } } })

    request('en')

    expect(logged()).toContainEqual(['No match found', { requestedVersion: '^1.0.0' }])
  })
})

describe('DynamicTranslationService debug log of an answer', () => {
  let topic: DynamicTranslationsTopic

  beforeEach(async () => {
    vi.stubGlobal('@onecx/integration-interface', {})
    vi.stubGlobal('onecx-shell-capabilities', undefined)
    setShellCapabilities([ShellCapability.DYNAMIC_TRANSLATIONS_TOPIC])
    log.mockClear()
    service = new DynamicTranslationService()
    topic = new DynamicTranslationsTopic()
    const results = request('en', [app, exact])
    getDynamicTranslationsCache()['en']['app']['1.2.0'] = { a: 'b' }

    await topic.publish({ type: DynamicTranslationsMessageType.RECEIVED })

    await vi.waitFor(() => expect(results).toHaveLength(1))
  })

  afterEach(() => {
    service.destroy()
    topic.destroy()
    vi.unstubAllGlobals()
  })

  it.each([
    ['Received message', { type: 'REQUESTED', isReceived: false }],
    ['Received message', { type: 'RECEIVED', isReceived: true }],
    ['Collected after message', { complete: true }],
    ['Translations complete, returning', { contextCount: 2 }],
  ])('given a waiting request, when it is answered, then "%s" is logged', (message, details) => {
    expect(logged()).toContainEqual([message, details])
  })

  it('given a waiting request, when an answer lacks its context, then it is logged as incomplete', async () => {
    request('en', [none])

    await topic.publish({ type: DynamicTranslationsMessageType.RECEIVED })

    await vi.waitFor(() => expect(logged()).toContainEqual(['Context incomplete', { context: none }]))
  })
})
