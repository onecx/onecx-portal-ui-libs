/**
 * @vitest-environment jsdom
 */
import { firstValueFrom } from 'rxjs'
import { ShellCapability } from '../models/shell-capability.model'
import { DynamicTranslationsMessageType } from '../topics/dynamic-translations/v1/dynamic-translations.model'
import {
  DynamicTranslationsMessage,
  DynamicTranslationsTopic,
} from '../topics/dynamic-translations/v1/dynamic-translations.topic'
import { setShellCapabilities } from '../utils/shell-capability.utils'
import { DynamicTranslationService } from './dynamic-translation.service'

const contexts = [{ name: 'common' }, { name: 'app', version: '1.0.0' }]
const emptyRecords = { common: {}, 'app@1.0.0': {} }
const received: DynamicTranslationsMessage = { type: DynamicTranslationsMessageType.RECEIVED }

describe('DynamicTranslationService capability checks and empty input', () => {
  let service: DynamicTranslationService
  let topic: DynamicTranslationsTopic

  beforeEach(() => {
    vi.stubGlobal('onecx-shell-capabilities', undefined)
    // Holds the translations cache.
    vi.stubGlobal('@onecx/integration-interface', {})
    service = new DynamicTranslationService()
    topic = new DynamicTranslationsTopic()
  })

  afterEach(() => {
    service.destroy()
    topic.destroy()
    vi.unstubAllGlobals()
  })

  it('given a shell without dynamic translations, when requested, then each context gets an empty record', async () => {
    setShellCapabilities([ShellCapability.PARAMETERS_TOPIC])

    const result = await firstValueFrom(service.getTranslations('en', contexts))

    expect(result).toEqual(emptyRecords)
  })

  it('given undefined shell capabilities, when requested, then each context gets an empty record', async () => {
    const result = await firstValueFrom(service.getTranslations('en', contexts))

    expect(result).toEqual(emptyRecords)
  })

  it('given a shell without dynamic translations, when requested, then nothing is asked from the shell', async () => {
    setShellCapabilities([])
    const messages: DynamicTranslationsMessage[] = []
    topic.subscribe((message) => messages.push(message))

    await firstValueFrom(service.getTranslations('en', contexts))
    await topic.publish(received)

    await vi.waitFor(() => expect(messages).toContainEqual(received))
    expect(messages).toEqual([received])
  })

  it('given no contexts, when translations are requested, then an empty result is emitted', async () => {
    setShellCapabilities([ShellCapability.DYNAMIC_TRANSLATIONS_TOPIC])

    const result = await firstValueFrom(service.getTranslations('en', []))

    expect(result).toEqual({})
  })
})
