import { TestBed } from '@angular/core/testing'
import {
  MissingTranslationHandler,
  TranslateLoader,
  TranslateModuleConfig,
  TranslateService,
  provideMissingTranslationHandler,
  provideTranslateLoader,
} from '@ngx-translate/core'
import { firstValueFrom, of } from 'rxjs'
import { provideTranslateServiceForRoot } from './provide-translate-service-for-root.utils'

class ValueLoader implements TranslateLoader {
  getTranslation(lang: string) {
    return of({ KEY: `Value ${lang}` })
  }
}

class MissingHandler implements MissingTranslationHandler {
  handle() {
    return 'missing'
  }
}

function injectTranslate(config?: TranslateModuleConfig) {
  TestBed.configureTestingModule({ providers: [provideTranslateServiceForRoot(config)] })
  return TestBed.inject(TranslateService)
}

describe('provideTranslateServiceForRoot', () => {
  it('given no config, when a key is translated, then the key comes back', async () => {
    const translate = injectTranslate()
    await firstValueFrom(translate.use('en'))

    expect(translate.instant('KEY')).toBe('KEY')
  })

  it('given a custom loader, when a language is used, then its translations apply', async () => {
    const translate = injectTranslate({ loader: provideTranslateLoader(ValueLoader) })

    await firstValueFrom(translate.use('en'))

    expect(translate.instant('KEY')).toBe('Value en')
  })

  it('given a custom missing translation handler, when a key is unknown, then the handler answers', () => {
    const translate = injectTranslate({ missingTranslationHandler: provideMissingTranslationHandler(MissingHandler) })

    expect(translate.instant('UNKNOWN')).toBe('missing')
  })

  it('given a language in the config, when the service is injected, then it is the current language', () => {
    const translate = injectTranslate({ loader: provideTranslateLoader(ValueLoader), lang: 'de' })

    expect(translate.getCurrentLang()).toBe('de')
    expect(translate.instant('KEY')).toBe('Value de')
  })

  it('given a fallback language, when the current one lacks a key, then the fallback is used', () => {
    const translate = injectTranslate({ loader: provideTranslateLoader(ValueLoader), fallbackLang: 'de' })

    expect(translate.getFallbackLang()).toBe('de')
    expect(translate.instant('KEY')).toBe('Value de')
  })
})
