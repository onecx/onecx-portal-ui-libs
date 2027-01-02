import { TestBed } from '@angular/core/testing'
import { EMPTY, Subject, firstValueFrom } from 'rxjs'
import { TranslationCacheService } from './translation-cache.service'

describe('TranslationCacheService with a load completing without a value', () => {
  let service: TranslationCacheService
  let originalCache: Window['onecxTranslations']

  beforeEach(() => {
    originalCache = window.onecxTranslations
    window.onecxTranslations = {}
    service = TestBed.inject(TranslationCacheService)
  })

  afterEach(() => {
    window.onecxTranslations = originalCache
  })

  it('given no cache entry, when the load completes empty, then an empty object is emitted', async () => {
    const url = 'empty-result-url'
    const result = await firstValueFrom(service.getTranslationFile(url, () => EMPTY))

    expect(result).toEqual({})
  })

  it('given no cache entry, when the load completes empty, then the entry is removed and the url published', async () => {
    const url = 'empty-cleanup-url'
    const published: string[] = []
    service.translationTopic$.subscribe((message) => published.push(message))

    service.getTranslationFile(url, () => EMPTY).subscribe({ error: () => undefined })

    await vi.waitFor(() => expect(published).toContain(url))
    expect(url in window.onecxTranslations).toBe(false)
  })

  it('given a caller waiting for a load, when the load completes empty, then the caller gets an empty object', async () => {
    const url = 'empty-waiting-url'
    const load = new Subject<object>()
    service.getTranslationFile(url, () => load).subscribe({ error: () => undefined })
    const waiting = firstValueFrom(service.getTranslationFile(url, () => EMPTY))

    load.complete()

    await expect(waiting).resolves.toEqual({})
  })
})
