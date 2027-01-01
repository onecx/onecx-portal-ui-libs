import { TranslateParser } from '@ngx-translate/core'
import { of } from 'rxjs'
import {
  appContext,
  onlyFor,
  provideIdentifiers,
  setupHandler,
} from './multi-language-missing-translation-handler.utils.test-helpers'

class MarkingParser extends TranslateParser {
  interpolate(value: unknown): string {
    return `parsed ${String(value)}`
  }
}

const contexts = [{ name: 'test-context', version: '1.0.0' }]

describe('MultiLanguageMissingTranslationHandler dynamic fallback', () => {
  function setupWithLocales(...providers: Parameters<typeof setupHandler>) {
    const setup = setupHandler(provideIdentifiers(appContext), ...providers)
    setup.publishProfile({ locales: ['fr', 'en'] })
    return setup
  }

  it('given only the shell holds the key for a later locale, when resolved, then it is emitted', async () => {
    const setup = setupWithLocales()
    setup.getTranslations.mockImplementation(onlyFor('en', { 'test-context@1.0.0': { key: 'Dynamic English' } }))

    const result = await setup.resolve('key')

    expect(result).toEqual(['Dynamic English'])
  })

  it('given an earlier locale without any translation, when resolved, then shell and loader are asked per locale', async () => {
    const setup = setupWithLocales()

    await setup.resolve('key')

    expect(setup.loader.requested.mock.calls).toEqual([['fr'], ['en']])
    expect(setup.getTranslations.mock.calls).toEqual([
      ['fr', contexts],
      ['en', contexts],
    ])
  })

  it('given empty dynamic records, when resolved, then the raw key is emitted', async () => {
    const setup = setupWithLocales()

    const result = await setup.resolve('missing.key')

    expect(result).toEqual(['missing.key'])
  })

  it('given interpolation parameters, when a dynamic value resolves, then they are applied', async () => {
    const setup = setupWithLocales()
    setup.getTranslations.mockReturnValue(of({ 'test-context@1.0.0': { greeting: 'Hello {{name}}' } }))

    const result = await setup.resolve('greeting', { name: 'World' })

    expect(result).toEqual(['Hello World'])
  })

  it('given records that hold parts of one namespace, when resolved, then they are deep-merged', async () => {
    const setup = setupWithLocales()
    setup.getTranslations.mockReturnValue(
      of({ 'one@1.0.0': { page: { title: 'Title' } }, 'two@2.0.0': { page: { text: 'Text' } } })
    )

    const result = await setup.resolve('page.title')

    expect(result).toEqual(['Title'])
  })

  it('given an own TranslateParser, when a key resolves, then that parser interpolates it', async () => {
    const setup = setupWithLocales({ provide: TranslateParser, useClass: MarkingParser })
    setup.loader.tables = { fr: { key: 'French' } }

    const result = await setup.resolve('key')

    expect(result).toEqual(['parsed French'])
  })

  it('given an own TranslateParser, when no source holds the key, then the raw key is not parsed', async () => {
    const setup = setupWithLocales({ provide: TranslateParser, useClass: MarkingParser })

    const result = await setup.resolve('missing.key')

    expect(result).toEqual(['missing.key'])
  })
})
