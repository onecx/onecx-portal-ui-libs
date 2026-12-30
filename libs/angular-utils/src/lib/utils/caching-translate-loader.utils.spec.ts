import { HttpClient, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http'
import { provideHttpClientTesting } from '@angular/common/http/testing'
import { Injector } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { firstValueFrom, of } from 'rxjs'
import { TranslationCacheService } from '../services/translation-cache.service'
import { CachingTranslateLoader } from './caching-translate-loader.utils'

describe('CachingTranslateLoader', () => {
  let http: HttpClient
  let translationCache: TranslationCacheService
  let injector: Injector
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [],
      imports: [],
      providers: [provideHttpClient(withInterceptorsFromDi()), provideHttpClientTesting()],
    }).compileComponents()
    http = TestBed.inject(HttpClient)
    translationCache = TestBed.inject(TranslationCacheService)
    injector = TestBed.inject(Injector)
    window['onecxTranslations'] = {}
  })

  it('should get translations', async () => {
    const translateLoader = new CachingTranslateLoader(translationCache, injector, `./assets/i18n/`, '.json')
    const translation = { testKey: 'my translation' }
    http.get = jest.fn().mockReturnValue(of(translation))
    expect(await firstValueFrom(translateLoader.getTranslation('en'))).toEqual(translation)
  })

  it('should load translations only once', async () => {
    let httpCalls = 0
    const translation = { testKey: 'my translation' }
    http.get = jest.fn().mockImplementation(() => {
      httpCalls++
      return of(translation)
    })

    const translateLoader = new CachingTranslateLoader(translationCache, injector, `./assets/i18n/`, '.json')
    const response = firstValueFrom(translateLoader.getTranslation('en'))
    const translateLoader2 = new CachingTranslateLoader(translationCache, injector, `./assets/i18n/`, '.json')
    const response2 = firstValueFrom(translateLoader2.getTranslation('en'))

    expect(await Promise.all([response, response2])).toEqual([translation, translation])
    expect(httpCalls).toEqual(1)
  })
})
