import { of } from 'rxjs'
import {
  appContext,
  provideIdentifiers,
  setupHandler,
} from './multi-language-missing-translation-handler.utils.test-helpers'

describe('MultiLanguageMissingTranslationHandler global language state', () => {
  function setupWithSpies() {
    const setup = setupHandler(provideIdentifiers(appContext))
    setup.publishProfile({ locales: ['fr', 'en'] })
    const mutations = [
      vi.spyOn(setup.translateService, 'reloadLang'),
      vi.spyOn(setup.translateService, 'use'),
      vi.spyOn(setup.translateService, 'setTranslation'),
    ]
    return { ...setup, mutations: () => mutations.map((spy) => spy.mock.calls.length) }
  }

  it('given the key is nowhere, when resolved, then the active language is not touched', async () => {
    const setup = setupWithSpies()

    const result = await setup.resolve('missing.key')

    expect(result).toEqual(['missing.key'])
    expect(setup.mutations()).toEqual([0, 0, 0])
  })

  it('given a dynamic translation, when resolved, then the active language is not touched', async () => {
    const setup = setupWithSpies()
    setup.getTranslations.mockReturnValue(of({ 'test-context@1.0.0': { key: 'Dynamic' } }))

    const result = await setup.resolve('key')

    expect(result).toEqual(['Dynamic'])
    expect(setup.mutations()).toEqual([0, 0, 0])
  })
})
