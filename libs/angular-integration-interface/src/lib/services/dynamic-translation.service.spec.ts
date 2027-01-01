import { TestBed } from '@angular/core/testing'
import {
  DynamicTranslationsMessage,
  DynamicTranslationsMessageType,
  DynamicTranslationsTopic,
  ShellCapability,
  getDynamicTranslationsCache,
  setShellCapabilities,
} from '@onecx/integration-interface'
import { firstValueFrom } from 'rxjs'
import { DynamicTranslationService } from './dynamic-translation.service'

const topics: DynamicTranslationsTopic[] = []

function createShellTopic() {
  const topic = new DynamicTranslationsTopic()
  topics.push(topic)
  const received: DynamicTranslationsMessage[] = []
  topic.subscribe((message) => received.push(message))
  return { topic, received }
}

const receivedMessage: DynamicTranslationsMessage = { type: DynamicTranslationsMessageType.RECEIVED }

describe('DynamicTranslationService', () => {
  let service: DynamicTranslationService

  beforeEach(() => {
    vi.stubGlobal('onecx-shell-capabilities', [])
    vi.stubGlobal('@onecx/integration-interface', {})
    service = TestBed.inject(DynamicTranslationService)
  })

  afterEach(() => {
    topics.splice(0).forEach((topic) => topic.destroy())
    vi.unstubAllGlobals()
  })

  it('given a shell without dynamic translations, when translations are requested, then every context has an empty record', async () => {
    const result = await firstValueFrom(service.getTranslations('en', [{ name: 'common' }]))

    expect(result).toStrictEqual({ common: {} })
  })

  it('given a shell with dynamic translations, when translations are requested, then the shell is asked for them', async () => {
    setShellCapabilities([ShellCapability.DYNAMIC_TRANSLATIONS_TOPIC])
    const shell = createShellTopic()

    service.getTranslations('en', [{ name: 'common', version: '1.0.0' }])

    await vi.waitFor(() =>
      expect(shell.received).toEqual([
        {
          type: DynamicTranslationsMessageType.REQUESTED,
          locale: 'en',
          contexts: [{ name: 'common', version: '1.0.0' }],
        },
      ])
    )
  })

  it('given requested translations, when the shell answers, then the translations are returned', async () => {
    setShellCapabilities([ShellCapability.DYNAMIC_TRANSLATIONS_TOPIC])
    const shell = createShellTopic()
    const result = firstValueFrom(service.getTranslations('en', [{ name: 'common', version: '1.0.0' }]))
    getDynamicTranslationsCache()['en']['common']['1.0.0'] = { title: 'Title' }

    await shell.topic.publish(receivedMessage)

    await expect(result).resolves.toStrictEqual({ 'common@1.0.0': { title: 'Title' } })
  })

  it('given a subscriber of the translations topic, when the shell publishes, then the subscriber receives the message', async () => {
    const received: DynamicTranslationsMessage[] = []
    service.dynamicTranslationsTopic$.subscribe((message) => received.push(message))

    await createShellTopic().topic.publish(receivedMessage)

    await vi.waitFor(() => expect(received).toEqual([receivedMessage]))
  })

  it('given a destroyed service, when the shell publishes, then its topic receives nothing', async () => {
    const received: DynamicTranslationsMessage[] = []
    service.dynamicTranslationsTopic$.subscribe((message) => received.push(message))
    const shell = createShellTopic()

    service.ngOnDestroy()
    await shell.topic.publish(receivedMessage)

    await vi.waitFor(() => expect(shell.received).toEqual([receivedMessage]))
    expect(received).toEqual([])
  })
})
