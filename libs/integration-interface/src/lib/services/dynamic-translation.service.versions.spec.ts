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

function translationsOf(versions: string[]) {
  return Object.fromEntries(versions.map((version) => [version, { from: version }]))
}

describe('DynamicTranslationService version matching', () => {
  const topics: DynamicTranslationsTopic[] = []
  let service: DynamicTranslationService
  let messages: DynamicTranslationsMessage[]

  function createTopic() {
    const topic = new DynamicTranslationsTopic()
    topics.push(topic)
    return topic
  }

  function cache(versions: string[]) {
    getDynamicTranslationsCache()['en'] = { app: translationsOf(versions) }
  }

  function request(version: string) {
    const results: unknown[] = []
    service.getTranslations('en', [{ name: 'app', version }]).subscribe((result) => results.push(result))
    return results
  }

  async function receiveTranslations(version: string) {
    Object.assign(getDynamicTranslationsCache()['en']['app'], translationsOf([version]))
    await createTopic().publish({ type: DynamicTranslationsMessageType.RECEIVED })
  }

  beforeEach(() => {
    // Holds the translations cache.
    vi.stubGlobal('@onecx/integration-interface', {})
    vi.stubGlobal('onecx-shell-capabilities', undefined)
    setShellCapabilities([ShellCapability.DYNAMIC_TRANSLATIONS_TOPIC])
    service = new DynamicTranslationService()
    service.dynamicTranslationsTopic$ = createTopic()
    messages = []
    createTopic().subscribe((message) => messages.push(message))
  })

  afterEach(() => {
    service?.destroy()
    topics.splice(0).forEach((topic) => topic.destroy())
    vi.unstubAllGlobals()
  })

  it.each([
    ['1.1.0', ['1.0.0', '1.1.0', '1.2.5'], '1.1.0'],
    ['=1.0.0', ['1.0.0', '1.1.0'], '1.0.0'],
    ['^1.0.0', ['1.0.0', '1.2.0'], '1.2.0'],
    ['^1.0.0', ['1.0.0', '1.9.0', '1.5.0', '2.0.0'], '1.9.0'],
    ['^8.0.0', ['8.0.0', '8.1.0'], '8.1.0'],
    ['^1.0.0', ['1.9.0', '1.10.0'], '1.10.0'],
    ['~1.2.0', ['1.2.0', '1.2.5', '1.2.3', '1.3.0'], '1.2.5'],
    ['>=1.1.0', ['1.0.0', '1.1.0', '1.2.5'], '1.2.5'],
    ['>=2.0.0', ['1.0.0', '2.0.0', '3.0.0'], '3.0.0'],
    ['>1.1.0', ['1.0.0', '1.1.0', '1.2.5'], '1.2.5'],
    ['<=1.1.0', ['1.0.0', '1.1.0', '1.2.5'], '1.1.0'],
    ['<1.1.0', ['1.0.0', '1.1.0', '1.2.5'], '1.0.0'],
    ['1.0.0 || 2.0.0', ['1.0.0', '2.0.0', '3.0.0'], '2.0.0'],
    ['^1 || ^3', ['1.0.0', '2.0.0', '3.0.0', '4.0.0'], '3.0.0'],
    ['>=1.0.0 <2.0.0', ['0.9.0', '1.0.0', '1.5.0', '2.0.0'], '1.5.0'],
    ['>=1.0.0 <1.5.0 || >=3.0.0', ['1.0.0', '1.5.0', '2.0.0', '3.0.0'], '3.0.0'],
    ['1.0.0 - 1.9.0', ['0.9.0', '1.0.0', '1.9.0', '2.0.0'], '1.9.0'],
    ['^0.1.0', ['0.1.0', '0.1.5', '0.2.0'], '0.1.5'],
    ['^0.0.1', ['0.0.1', '0.0.2'], '0.0.1'],
    ['^0.0.0', ['0.0.0', '0.0.1'], '0.0.0'],
  ])('given the request "%s" and the cache %j, when requested, then %s is used', (range, versions, used) => {
    cache(versions)

    const results = request(range)

    expect(results).toStrictEqual([{ [`app@${range}`]: { from: used } }])
  })

  it.each([
    ['1.4.0', '1.5.0'],
    ['~1.4.0', '1.5.0'],
    ['>=2.0.0', '1.5.0'],
    ['^0.1.0', '0.2.0'],
    ['^0.0.1', '0.0.2'],
    ['>=1.0.0 <2.0.0', '2.0.0'],
  ])('given the request "%s" and only %s cached, when requested, then it is asked for', async (range, version) => {
    cache([version])

    const results = request(range)

    await vi.waitFor(() =>
      expect(messages).toStrictEqual([
        { type: DynamicTranslationsMessageType.REQUESTED, locale: 'en', contexts: [{ name: 'app', version: range }] },
      ])
    )
    expect(results).toEqual([])
  })

  it('given no matching version, when one is received, then it is used', async () => {
    cache(['1.5.0'])
    const results = request('>=2.0.0')

    await receiveTranslations('2.1.0')

    await vi.waitFor(() => expect(results).toStrictEqual([{ 'app@>=2.0.0': { from: '2.1.0' } }]))
  })
})
