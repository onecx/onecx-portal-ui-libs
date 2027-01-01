import { Provider } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import {
  InterpolationParameters,
  provideTranslateLoader,
  provideTranslateService,
  TranslateLoader,
  TranslateService,
} from '@ngx-translate/core'
import { DynamicTranslationService } from '@onecx/angular-integration-interface'
import { provideUserServiceMock, UserServiceMock } from '@onecx/angular-integration-interface/mocks'
import { UserProfile, UserSettings } from '@onecx/integration-interface'
import { lastValueFrom, Observable, of, toArray } from 'rxjs'
import { MULTI_LANGUAGE_IDENTIFIER, MultiLanguageIdentifier } from '../injection-tokens/multi-language-identifier'
import { MultiLanguageMissingTranslationHandler } from './multi-language-missing-translation-handler.utils'

type Records = Record<string, Record<string, unknown>>

/** Loader backed by in-memory tables. Like the loaders of the library, it may yield any parsed JSON. */
export class TableTranslateLoader implements TranslateLoader {
  tables: Records = {}
  readonly requested = vi.fn()

  getTranslation(lang: string): Observable<any> {
    this.requested(lang)
    return of(this.tables[lang] ?? {})
  }
}

export const appContext: MultiLanguageIdentifier = { name: 'test-context', version: '1.0.0', type: 'app' }

export function provideIdentifiers(...identifiers: MultiLanguageIdentifier[]): Provider {
  return { provide: MULTI_LANGUAGE_IDENTIFIER, useValue: identifiers }
}

/** Configures the handler with a real TranslateService and a fake dynamic translation source. */
export function setupHandler(...providers: Provider[]) {
  const getTranslations = vi.fn((_lang: string, _contexts: object[]): Observable<Records> => of({}))
  TestBed.configureTestingModule({
    providers: [
      provideUserServiceMock(),
      provideTranslateService({ loader: provideTranslateLoader(TableTranslateLoader) }),
      { provide: DynamicTranslationService, useValue: { getTranslations } },
      MultiLanguageMissingTranslationHandler,
      ...providers,
    ],
  })
  const handler = TestBed.inject(MultiLanguageMissingTranslationHandler)
  const translateService = TestBed.inject(TranslateService)
  const loader = translateService.currentLoader as TableTranslateLoader

  function publishProfile(settings?: UserSettings): void {
    const profile: UserProfile = { userId: 'user', person: {}, settings }
    TestBed.inject(UserServiceMock).profile$.publish(profile)
  }

  function resolve(key: string, interpolateParams?: InterpolationParameters): Promise<string[]> {
    return lastValueFrom(handler.handle({ key, translateService, interpolateParams }).pipe(toArray()))
  }

  return { handler, translateService, loader, getTranslations, publishProfile, resolve }
}

/** Dynamic translations which the shell only holds for the given language. */
export function onlyFor(language: string, records: Records) {
  return (lang: string): Observable<Records> => of(lang === language ? records : {})
}
