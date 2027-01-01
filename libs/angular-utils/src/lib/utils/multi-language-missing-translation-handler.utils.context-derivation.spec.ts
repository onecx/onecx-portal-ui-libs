import { APP_ID, createEnvironmentInjector, EnvironmentInjector, Provider } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { firstValueFrom, of } from 'rxjs'
import { MultiLanguageMissingTranslationHandler } from './multi-language-missing-translation-handler.utils'
import {
  appContext,
  provideIdentifiers,
  setupHandler,
} from './multi-language-missing-translation-handler.utils.test-helpers'

const appElement: Provider = { provide: APP_ID, useValue: { appElementName: 'my-app' } }
const library = { name: 'test-lib', version: '1.0.0', type: 'lib' as const }

describe('MultiLanguageMissingTranslationHandler context derivation', () => {
  async function requestedContexts(...providers: Provider[]) {
    const setup = setupHandler(...providers)
    setup.publishProfile({ locales: ['en'] })
    await setup.resolve('key')
    return setup.getTranslations.mock.calls[0][1]
  }

  it('given an app identifier, when resolved, then its context is requested', async () => {
    const contexts = await requestedContexts(provideIdentifiers(appContext))

    expect(contexts).toEqual([{ name: 'test-context', version: '1.0.0' }])
  })

  it('given no identifier, when resolved, then no context is requested', async () => {
    const contexts = await requestedContexts()

    expect(contexts).toEqual([])
  })

  it('given no app identity, when resolved, then no context is requested', async () => {
    const contexts = await requestedContexts({ provide: APP_ID, useValue: undefined })

    expect(contexts).toEqual([])
  })

  it('given only an app element name, when resolved, then the app context is requested', async () => {
    const contexts = await requestedContexts(appElement)

    expect(contexts).toEqual([{ name: 'my-app' }])
  })

  it('given only library identifiers, when resolved, then the app context is added', async () => {
    const contexts = await requestedContexts(provideIdentifiers(library), appElement)

    expect(contexts).toEqual([{ name: 'test-lib', version: '1.0.0' }, { name: 'my-app' }])
  })

  it('given an app identifier among libraries, when resolved, then no second app context is added', async () => {
    const contexts = await requestedContexts(provideIdentifiers(library, appContext), appElement)

    expect(contexts).toEqual([
      { name: 'test-lib', version: '1.0.0' },
      { name: 'test-context', version: '1.0.0' },
    ])
  })

  it('given identifiers of a parent injector only, when a child handler resolves, then they are not requested', async () => {
    const setup = setupHandler(provideIdentifiers(appContext))
    setup.publishProfile({ locales: ['en'] })
    const parent = TestBed.inject(EnvironmentInjector)
    const child = createEnvironmentInjector([MultiLanguageMissingTranslationHandler], parent)
    const params = { key: 'key', translateService: setup.translateService }

    await firstValueFrom(child.get(MultiLanguageMissingTranslationHandler).handle(params))

    expect(setup.getTranslations).toHaveBeenCalledWith('en', [])
    child.destroy()
  })

  it('given a dynamic value of the app context, when resolved, then it is emitted', async () => {
    const setup = setupHandler(provideIdentifiers(library), appElement)
    setup.publishProfile({ locales: ['en'] })
    setup.getTranslations.mockReturnValue(of({ 'test-lib@1.0.0': {}, 'my-app': { 'app.key': 'App Value' } }))

    const result = await setup.resolve('app.key')

    expect(result).toEqual(['App Value'])
  })
})
