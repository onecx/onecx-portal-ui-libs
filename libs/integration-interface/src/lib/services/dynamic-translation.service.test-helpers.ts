import { DynamicTranslationsMessageType } from '../topics/dynamic-translations/v1/dynamic-translations.model'
import {
  DynamicTranslationsMessage,
  DynamicTranslationsTopic,
} from '../topics/dynamic-translations/v1/dynamic-translations.topic'
import {
  DynamicTranslationsCache,
  DynamicTranslationService,
  getDynamicTranslationsCache,
  TranslationContext,
} from './dynamic-translation.service'

export const received: DynamicTranslationsMessage = { type: DynamicTranslationsMessageType.RECEIVED }

function trackedTopic(topics: DynamicTranslationsTopic[]) {
  const topic = new DynamicTranslationsTopic()
  topics.push(topic)
  return topic
}

/** A service on a real topic, with a listener recording every message. Call `destroy()` after each test. */
export function createServiceHarness() {
  const topics: DynamicTranslationsTopic[] = []
  const createTopic = () => trackedTopic(topics)
  const messages: DynamicTranslationsMessage[] = []
  const service = new DynamicTranslationService()

  // Created first, so the service receives each message before the listener does.
  service.dynamicTranslationsTopic$ = createTopic()
  createTopic().subscribe((message) => messages.push(message))

  return {
    service,
    messages,
    createTopic,
    request(contexts: TranslationContext[], locale = 'en') {
      const results: unknown[] = []
      service.getTranslations(locale, contexts).subscribe((result) => results.push(result))
      return results
    },
    cache(translations: DynamicTranslationsCache[string]) {
      getDynamicTranslationsCache()['en'] = translations
    },
    destroy() {
      service.destroy()
      topics.splice(0).forEach((topic) => topic.destroy())
    },
  }
}
