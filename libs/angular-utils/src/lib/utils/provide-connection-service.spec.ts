import { Provider } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { TranslateService } from '@ngx-translate/core'
import { provideUserServiceMock, UserServiceMock } from '@onecx/angular-integration-interface/mocks'
import { provideTranslateTestingService } from '@onecx/angular-testing'
import { Optimus } from '@openng/optimus-ui/config'
import { TranslationConnectionService } from '../services/translation-connection.service'
import { provideTranslationConnectionService } from './provide-connection-service'

function setup(connectionProviders: Array<Provider | ReturnType<typeof provideTranslationConnectionService>>) {
  TestBed.configureTestingModule({
    providers: [provideUserServiceMock(), provideTranslateTestingService({}), Optimus, ...connectionProviders],
  })
  const translateService = TestBed.inject(TranslateService)
  return {
    lang$: TestBed.inject(UserServiceMock).lang$,
    use: vi.spyOn(translateService, 'use'),
  }
}

describe('provideTranslationConnectionService', () => {
  it('given the providers, when the user language changes, then the translations use it without injecting the service', () => {
    const { lang$, use } = setup([provideTranslationConnectionService()])

    lang$.next('de')

    expect(use).toHaveBeenCalledWith('de')
  })

  it('given the providers, when the service is injected twice, then the same instance is returned', () => {
    setup([provideTranslationConnectionService()])

    const first = TestBed.inject(TranslationConnectionService)

    expect(TestBed.inject(TranslationConnectionService)).toBe(first)
  })

  it('given a destroyed environment, when the user language changes, then the translations are not changed', () => {
    const { lang$, use } = setup([provideTranslationConnectionService()])
    lang$.next('de')

    TestBed.resetTestingModule()
    lang$.next('fr')

    expect(use).toHaveBeenCalledWith('de')
    expect(use).not.toHaveBeenCalledWith('fr')
  })

  it('given no providers, when the user language changes, then the translations are not changed', () => {
    const { lang$, use } = setup([])

    lang$.next('de')

    expect(use).not.toHaveBeenCalled()
  })
})
