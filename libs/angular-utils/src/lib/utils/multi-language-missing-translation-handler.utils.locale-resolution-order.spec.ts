import {
  appContext,
  provideIdentifiers,
  setupHandler,
} from './multi-language-missing-translation-handler.utils.test-helpers'

describe('MultiLanguageMissingTranslationHandler locale resolution order', () => {
  let setup: ReturnType<typeof setupHandler>

  beforeEach(() => {
    setup = setupHandler(provideIdentifiers(appContext))
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['de'])
    setup.loader.tables = { fr: { key: 'French' }, en: { key: 'English' }, de: { key: 'German' } }
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('given profile locales, when a key is missing, then only the first matching locale is emitted', async () => {
    setup.publishProfile({ locales: ['fr', 'en'] })

    const result = await setup.resolve('key')

    expect(result).toEqual(['French'])
  })

  it('given settings without locales, when a key is missing, then the browser locales are used', async () => {
    setup.publishProfile({})

    const result = await setup.resolve('key')

    expect(result).toEqual(['German'])
  })

  it('given a profile without settings, when a key is missing, then the browser locales are used', async () => {
    setup.publishProfile()

    const result = await setup.resolve('key')

    expect(result).toEqual(['German'])
  })
})
