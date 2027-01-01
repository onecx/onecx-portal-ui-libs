import { of } from 'rxjs'
import {
  appContext,
  provideIdentifiers,
  setupHandler,
} from './multi-language-missing-translation-handler.utils.test-helpers'

describe('MultiLanguageMissingTranslationHandler dynamic value shapes', () => {
  let setup: ReturnType<typeof setupHandler>

  function resolveDynamic(value: unknown) {
    setup.getTranslations.mockReturnValue(of({ 'test-context@1.0.0': { key: value } }))
    return setup.resolve('key')
  }

  beforeEach(() => {
    setup = setupHandler(provideIdentifiers(appContext))
    setup.publishProfile({ locales: ['en'] })
  })

  it('given a dynamic string, when resolved, then it is emitted', async () => {
    expect(await resolveDynamic('String Value')).toEqual(['String Value'])
  })

  it('given a dynamic function, when resolved, then its result is emitted', async () => {
    expect(await resolveDynamic(() => 'From function')).toEqual(['From function'])
  })

  it('given a dynamic number, when resolved, then it is emitted as text', async () => {
    expect(await resolveDynamic(123)).toEqual(['123'])
  })

  it('given a dynamic boolean, when resolved, then it is emitted as text', async () => {
    expect(await resolveDynamic(true)).toEqual(['true'])
  })

  it('given a dynamic bigint, when resolved, then it is emitted as text', async () => {
    expect(await resolveDynamic(BigInt(42))).toEqual(['42'])
  })

  it('given a dynamic object instead of a text, when resolved, then the raw key is emitted', async () => {
    expect(await resolveDynamic({ nested: 'value' })).toEqual(['key'])
  })
})
