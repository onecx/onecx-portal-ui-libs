import { of, throwError } from 'rxjs'
import {
  appContext,
  provideIdentifiers,
  setupHandler,
} from './multi-language-missing-translation-handler.utils.test-helpers'

describe('MultiLanguageMissingTranslationHandler static lookup', () => {
  let setup: ReturnType<typeof setupHandler>

  beforeEach(() => {
    setup = setupHandler(provideIdentifiers(appContext))
    setup.publishProfile({ locales: ['fr', 'en', 'pl'] })
  })

  it('given a static translation, when resolved, then it is emitted', async () => {
    setup.loader.tables = { fr: { key: 'French' } }

    const result = await setup.resolve('key')

    expect(result).toEqual(['French'])
  })

  it('given a static translation, when resolved, then the dynamic source is not consulted', async () => {
    setup.loader.tables = { fr: { key: 'French' } }

    await setup.resolve('key')

    expect(setup.getTranslations).not.toHaveBeenCalled()
  })

  it('given only the last locale holds the key, when resolved, then its value is emitted', async () => {
    setup.loader.tables = { pl: { key: 'Polish' } }

    const result = await setup.resolve('key')

    expect(result).toEqual(['Polish'])
  })

  it('given the key is nowhere, when resolved, then every locale is asked in order', async () => {
    await setup.resolve('missing.key')

    expect(setup.loader.requested.mock.calls).toEqual([['fr'], ['en'], ['pl']])
  })

  it('given the key is nowhere, when resolved, then the raw key is emitted', async () => {
    const result = await setup.resolve('missing.key')

    expect(result).toEqual(['missing.key'])
  })

  it('given a loader that fails, when resolved, then the raw key is emitted', async () => {
    vi.spyOn(setup.loader, 'getTranslation').mockReturnValue(throwError(() => new Error('Loader failed')))

    const result = await setup.resolve('broken.key')

    expect(result).toEqual(['broken.key'])
  })

  it('given a loader that fails for one locale, when resolved, then the next locale is tried', async () => {
    vi.spyOn(setup.loader, 'getTranslation')
      .mockReturnValueOnce(throwError(() => new Error('Loader failed')))
      .mockReturnValue(of({ key: 'English' }))

    const result = await setup.resolve('key')

    expect(result).toEqual(['English'])
  })

  it('given a nested static translation, when resolved by its dotted key, then it is emitted', async () => {
    setup.loader.tables = { fr: { nested: { key: 'Nested' } } }

    const result = await setup.resolve('nested.key')

    expect(result).toEqual(['Nested'])
  })

  it('given a static number, when resolved, then it is emitted as text', async () => {
    setup.loader.tables = { fr: { key: 123 } }

    const result = await setup.resolve('key')

    expect(result).toEqual(['123'])
  })

  it('given a static function, when resolved, then its result is emitted', async () => {
    setup.loader.tables = { fr: { key: () => 'From function' } }

    const result = await setup.resolve('key')

    expect(result).toEqual(['From function'])
  })
})
