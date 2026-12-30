import { TestBed } from '@angular/core/testing'
import { TranslateLoader } from '@ngx-translate/core'
import { firstValueFrom, lastValueFrom, Observable, of, toArray } from 'rxjs'
import { OnecxTranslateLoader } from './onecx-translate-loader.utils'
import { TRANSLATION_PATH } from '../injection-tokens/translation-path'

jest.mock('./caching-translate-loader.utils', () => {
  class FakeCachingTranslateLoader {
    constructor(public path: string) {}
  }

  return {
    CachingTranslateLoader: jest.fn().mockImplementation(function (_service, _injector, path, _suffix) {
      return new FakeCachingTranslateLoader(path)
    }),
  }
})

jest.mock('./translate.combined.loader', () => {
  class FakeTranslateCombinedLoader implements TranslateLoader {
    public lastLanguage: string | undefined
    public loaders: TranslateLoader[] = []
    constructor(
      private result: any,
      ...loaders: TranslateLoader[]
    ) {
      this.loaders = loaders
    }

    getTranslation(lang: string): Observable<any> {
      this.lastLanguage = lang
      return of(this.result)
    }
  }

  return {
    TranslateCombinedLoader: jest.fn().mockImplementation(function (...loaders: TranslateLoader[]) {
      return new FakeTranslateCombinedLoader({ hello: 'world' }, ...loaders)
    }),
  }
})

describe('OnecxTranslateLoader', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        OnecxTranslateLoader,
        {
          provide: TRANSLATION_PATH,
          useValue: ['assets/i18n/', of('assets/more-i18n/')],
        },
      ],
    })
  })

  describe('creation', () => {
    it('should be created', () => {
      const onecxTranslateLoader = TestBed.inject(OnecxTranslateLoader)
      expect(onecxTranslateLoader).toBeTruthy()
    })

    it('should create TranslateCombinedLoader with unique paths', async () => {
      const onecxTranslateLoader = TestBed.inject(OnecxTranslateLoader)
      const loader: any = await firstValueFrom((onecxTranslateLoader as any).translateLoader$)
      expect(loader).toBeTruthy()
      expect(loader.loaders.length).toBe(2) // Ensure no duplicates
      expect(loader.loaders[0].path).toBe('assets/i18n/')
      expect(loader.loaders[1].path).toBe('assets/more-i18n/')
    })
  })

  describe('getTranslation', () => {
    it('should get translations', async () => {
      const onecxTranslateLoader = TestBed.inject(OnecxTranslateLoader)

      expect(await firstValueFrom(onecxTranslateLoader.getTranslation('en'))).toEqual({ hello: 'world' })
    })

    it('should return empty object if no loader', async () => {
      const onecxTranslateLoader = TestBed.inject(OnecxTranslateLoader)
      ;(onecxTranslateLoader as any).translateLoader$ = of(null)

      expect(await firstValueFrom(onecxTranslateLoader.getTranslation('en'))).toEqual({})
    })
  })

  describe('without TRANSLATION_PATH', () => {
    beforeEach(() => {
      TestBed.resetTestingModule()
      TestBed.configureTestingModule({
        providers: [OnecxTranslateLoader],
      })
    })

    it('should handle missing TRANSLATION_PATH', () => {
      const onecxTranslateLoader = TestBed.inject(OnecxTranslateLoader)
      expect((onecxTranslateLoader as any).translationPaths).toEqual([])
    })

    it('should emit an empty object and complete without a TRANSLATION_PATH provider', async () => {
      const onecxTranslateLoader = TestBed.inject(OnecxTranslateLoader)
      const emissions = await lastValueFrom(onecxTranslateLoader.getTranslation('en').pipe(toArray()))
      expect(emissions).toEqual([{}])
    })
  })

  describe('with empty TRANSLATION_PATH', () => {
    beforeEach(() => {
      TestBed.resetTestingModule()
      TestBed.configureTestingModule({
        providers: [OnecxTranslateLoader, { provide: TRANSLATION_PATH, useValue: [] }],
      })
    })

    it('should emit an empty object and complete with an empty path list', async () => {
      const onecxTranslateLoader = TestBed.inject(OnecxTranslateLoader)
      const emissions = await lastValueFrom(onecxTranslateLoader.getTranslation('en').pipe(toArray()))
      expect(emissions).toEqual([{}])
    })
  })
})
