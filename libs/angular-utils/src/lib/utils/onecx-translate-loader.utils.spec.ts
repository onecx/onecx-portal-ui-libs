import { TestBed } from '@angular/core/testing'
import { TranslateLoader } from '@ngx-translate/core'
import { BehaviorSubject, firstValueFrom, lastValueFrom, Observable, of, Subject, Subscriber, toArray } from 'rxjs'
import { TRANSLATION_PATH } from '../injection-tokens/translation-path'
import { CachingTranslateLoader } from './caching-translate-loader.utils'
import { OnecxTranslateLoader } from './onecx-translate-loader.utils'

type LoaderArguments = ConstructorParameters<typeof CachingTranslateLoader>

vi.mock('./caching-translate-loader.utils', () => ({
  CachingTranslateLoader: vi.fn(function (...[, , path, suffix]: LoaderArguments): TranslateLoader {
    return { getTranslation: (lang: string) => of({ [`${path}`]: `${lang}${suffix}` }) }
  }),
}))

type TranslationPaths = (string | Observable<string> | Promise<string>)[]

function createLoader(paths?: TranslationPaths): OnecxTranslateLoader {
  const pathProviders = paths ? [{ provide: TRANSLATION_PATH, useValue: paths }] : []
  TestBed.configureTestingModule({ providers: [OnecxTranslateLoader, ...pathProviders] })
  return TestBed.inject(OnecxTranslateLoader)
}

function emissionsOf(loader: OnecxTranslateLoader, lang: string) {
  return lastValueFrom(loader.getTranslation(lang).pipe(toArray()))
}

describe('OnecxTranslateLoader', () => {
  beforeEach(() => {
    vi.mocked(CachingTranslateLoader).mockClear()
  })

  it('given two translation paths, when a language is requested, then the translations of both paths are combined', async () => {
    const loader = createLoader(['a/', 'b/'])

    const translations = await firstValueFrom(loader.getTranslation('en'))

    expect(translations).toEqual({ 'a/': 'en.json', 'b/': 'en.json' })
  })

  it('given the same path twice, when a language is requested, then one caching loader is created for it', async () => {
    const loader = createLoader(['a/', 'a/'])

    await firstValueFrom(loader.getTranslation('en'))

    expect(CachingTranslateLoader).toHaveBeenCalledTimes(1)
  })

  it('given a string, an Observable and a Promise as paths, when a language is requested, then all three paths are used', async () => {
    const loader = createLoader(['a/', of('b/'), Promise.resolve('c/')])

    const translations = await firstValueFrom(loader.getTranslation('en'))

    expect(translations).toEqual({ 'a/': 'en.json', 'b/': 'en.json', 'c/': 'en.json' })
  })

  it('given a path Observable, when two languages are requested, then it is subscribed once', async () => {
    const subscribe = vi.fn((subscriber: Subscriber<string>) => subscriber.next('a/'))
    const loader = createLoader([new Observable(subscribe)])

    await firstValueFrom(loader.getTranslation('en'))
    await firstValueFrom(loader.getTranslation('de'))

    expect(subscribe).toHaveBeenCalledTimes(1)
  })

  it('given a first request, when a second language is requested, then the caching loader is reused', async () => {
    const loader = createLoader(['a/'])

    await firstValueFrom(loader.getTranslation('en'))
    await firstValueFrom(loader.getTranslation('de'))

    expect(CachingTranslateLoader).toHaveBeenCalledTimes(1)
  })

  it('given a path that has not emitted, when a language is requested, then the translation waits for it', () => {
    const path$ = new Subject<string>()
    const loader = createLoader([of('a/'), path$])
    const received = vi.fn()

    loader.getTranslation('en').subscribe(received)

    expect(received).not.toHaveBeenCalled()
    path$.next('b/')
    expect(received).toHaveBeenCalledWith({ 'a/': 'en.json', 'b/': 'en.json' })
  })

  it('given a path source that stays open, when a language is requested, then the translation completes with one emission', async () => {
    const path$ = new BehaviorSubject('a/')
    const loader = createLoader([path$])
    await emissionsOf(loader, 'en')

    const emissions = await emissionsOf(loader, 'de')

    expect(emissions).toEqual([{ 'a/': 'de.json' }])
  })

  it('given no TRANSLATION_PATH provider, when a language is requested, then an empty translation is emitted', async () => {
    const loader = createLoader()

    const emissions = await emissionsOf(loader, 'en')

    expect(emissions).toEqual([{}])
  })

  it('given an empty path list, when a language is requested, then an empty translation is emitted', async () => {
    const loader = createLoader([])

    const emissions = await emissionsOf(loader, 'en')

    expect(emissions).toEqual([{}])
  })
})
