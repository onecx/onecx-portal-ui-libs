import { TestBed } from '@angular/core/testing'
import { ReplaySubject, firstValueFrom, of } from 'rxjs'
import { FAILURE_MARKER_KEY, TranslationCacheService, isFailureMarker } from './translation-cache.service'
import { FakeTopic } from '@onecx/accelerator'

describe('TranslationCacheService', () => {
  let translationCache: TranslationCacheService

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [],
      imports: [],
      providers: [TranslationCacheService],
    }).compileComponents()
    translationCache = TestBed.inject(TranslationCacheService)
    ;(translationCache as any).translationTopic$ = new FakeTopic<string>()
  })

  afterEach(() => {
    window['onecxTranslations'] = {}
  })

  it('should be created', () => {
    expect(translationCache).toBeTruthy()
  })

  describe('getTranslationFile', () => {
    it('should return cached translation if available', async () => {
      window['onecxTranslations'] = { testUrl: { key: 'cachedValue' } }
      const result = await firstValueFrom(translationCache.getTranslationFile('testUrl', () => of({ key: 'value' })))
      expect(result).toEqual({ key: 'cachedValue' })
    })

    it('should load and cache translation if not available', () => {
      const subject = new ReplaySubject<any>(1)

      let counter = 0
      let v1 = undefined
      let v2 = undefined
      translationCache
        .getTranslationFile('testUrl', () => {
          counter++
          return subject
        })
        .subscribe((v) => {
          v1 = v
        })
      translationCache
        .getTranslationFile('testUrl', () => {
          counter++
          return subject
        })
        .subscribe((v) => {
          v2 = v
        })
      expect(counter).toBe(1)

      const trans = { key: 'value' }
      subject.next(trans)
      expect(v1).toBe(trans)
      expect(v2).toBe(trans)
    })

    it('should write the failure marker and emit an empty translation set when a load fails', async () => {
      const subject = new ReplaySubject<any>(1)
      const result = firstValueFrom(translationCache.getTranslationFile('testUrl', () => subject))
      setTimeout(() => subject.error(new Error('failed')), 0)
      await expect(result).resolves.toEqual({})
      expect(window['onecxTranslations']['testUrl']).toEqual({ [FAILURE_MARKER_KEY]: true })
      expect(isFailureMarker(window['onecxTranslations']['testUrl'])).toBe(true)
    })

    it('should not re-request a translation file that already failed to load', async () => {
      const failingSubject = new ReplaySubject<any>(1)
      let cacheMissCalls = 0

      const firstResult = firstValueFrom(
        translationCache.getTranslationFile('testUrl', () => {
          cacheMissCalls++
          return failingSubject
        })
      )
      setTimeout(() => failingSubject.error(new Error('failed')), 0)
      await expect(firstResult).resolves.toEqual({})

      const result = await firstValueFrom(
        translationCache.getTranslationFile('testUrl', () => {
          cacheMissCalls++
          return of({ key: 'value' })
        })
      )
      expect(result).toEqual({})
      expect(cacheMissCalls).toBe(1)
    })

    it('should honour a failure marker written by another app', async () => {
      let cacheMissCalls = 0
      // Simulate another app on the page having recorded the failure
      window['onecxTranslations'] = { testUrl: { [FAILURE_MARKER_KEY]: true } }
      const result = await firstValueFrom(
        translationCache.getTranslationFile('testUrl', () => {
          cacheMissCalls++
          return of({ key: 'value' })
        })
      )
      expect(result).toEqual({})
      expect(cacheMissCalls).toBe(0)
    })

    it('should give an empty translation set to a caller waiting during a failure, not the marker', async () => {
      const subject = new ReplaySubject<any>(1)
      let counter = 0
      let firstResult: any
      let secondResult: any
      const firstCompleted = new Promise<void>((resolve) => {
        translationCache
          .getTranslationFile('testUrl', () => {
            counter++
            return subject
          })
          .subscribe({
            next: (v) => {
              firstResult = v
            },
            complete: () => resolve(),
          })
      })
      const secondCompleted = new Promise<void>((resolve) => {
        translationCache
          .getTranslationFile('testUrl', () => {
            counter++
            return subject
          })
          .subscribe({
            next: (v) => {
              secondResult = v
            },
            complete: () => resolve(),
          })
      })
      expect(counter).toBe(1)

      setTimeout(() => subject.error(new Error('failed')), 0)
      await Promise.all([firstCompleted, secondCompleted])

      expect(firstResult).toEqual({})
      expect(secondResult).toEqual({})
      expect(secondResult).not.toEqual({ [FAILURE_MARKER_KEY]: true })
    })

    it('should give an empty translation set to a waiting caller if the entry is still null', async () => {
      window['onecxTranslations'] = { testUrl: null }
      const result = firstValueFrom(translationCache.getTranslationFile('testUrl', () => of({ key: 'value' })))
      translationCache.translationTopic$.publish('testUrl')
      await expect(result).resolves.toEqual({})
    })
  })

  describe('failure marker contract', () => {
    it('should expose the reserved failure-marker key for consumers sharing the page-wide cache', () => {
      expect(FAILURE_MARKER_KEY).toBe('__onecxTranslationLoadFailed')
    })

    it('should identify failure markers with isFailureMarker', () => {
      expect(isFailureMarker({ [FAILURE_MARKER_KEY]: true })).toBe(true)
      expect(isFailureMarker({ [FAILURE_MARKER_KEY]: false })).toBe(false)
      expect(isFailureMarker({ key: 'value' })).toBe(false)
      expect(isFailureMarker(null)).toBe(false)
      expect(isFailureMarker(undefined)).toBe(false)
    })
  })
})
