import { TranslateLoader, TranslationObject } from '@ngx-translate/core'
import { Observable, Subject, of, throwError } from 'rxjs'
import { TranslateCombinedLoader } from './translate.combined.loader'

const loggedErrors = vi.hoisted(() => vi.fn())

vi.mock('./logger.utils', () => ({
  createLogger: (location: string) => ({
    error: (...message: unknown[]) => loggedErrors(location, ...message),
  }),
}))

class FakeLoader implements TranslateLoader {
  readonly requestedLanguages: string[] = []

  constructor(private readonly translations: Observable<TranslationObject>) {}

  getTranslation(lang: string): Observable<TranslationObject> {
    this.requestedLanguages.push(lang)
    return this.translations
  }
}

function loading(translations: TranslationObject): FakeLoader {
  return new FakeLoader(of(translations))
}

function failing(error: Error = new Error('not found')): FakeLoader {
  return new FakeLoader(throwError(() => error))
}

function collect(...loaders: TranslateLoader[]) {
  const values: TranslationObject[] = []
  const result = { values, completed: false }
  new TranslateCombinedLoader(...loaders).getTranslation('en').subscribe({
    next: (value) => result.values.push(value),
    complete: () => (result.completed = true),
  })
  return result
}

describe('TranslateCombinedLoader', () => {
  afterEach(() => {
    loggedErrors.mockClear()
  })

  it('given loaders with disjoint keys, when translations are requested, then all keys are emitted once', () => {
    const result = collect(loading({ first: 'a' }), loading({ second: 'b' }))

    expect(result).toStrictEqual({ values: [{ first: 'a', second: 'b' }], completed: true })
  })

  it('given loaders with the same nested key, when translations are requested, then the later loader wins and siblings are kept', () => {
    const result = collect(
      loading({ section: { title: 'old', left: 'l' } }),
      loading({ section: { title: 'new', right: 'r' } })
    )

    expect(result.values).toStrictEqual([{ section: { title: 'new', left: 'l', right: 'r' } }])
  })

  it('given one failing loader, when translations are requested, then the other translations are emitted', () => {
    const result = collect(failing(), loading({ key: 'value' }))

    expect(result).toStrictEqual({ values: [{ key: 'value' }], completed: true })
  })

  it('given a failing loader, when translations are requested, then the failure is logged', () => {
    const error = new Error('broken file')
    const loader = failing(error)

    collect(loader)

    expect(loggedErrors).toHaveBeenCalledWith(
      'TranslateCombinedLoader',
      'Failed to load translation file',
      loader,
      error
    )
  })

  it('given only failing loaders, when translations are requested, then an empty object is emitted', () => {
    const result = collect(failing(), failing())

    expect(result).toStrictEqual({ values: [{}], completed: true })
  })

  it('given a slow and a fast loader, when translations are requested, then the result is emitted after both finished', () => {
    const slow = new Subject<TranslationObject>()
    const loaders = [new FakeLoader(slow), loading({ fast: 'f' })]
    const received: TranslationObject[] = []
    new TranslateCombinedLoader(...loaders).getTranslation('de').subscribe((value) => received.push(value))
    const receivedBeforeSlow = [...received]

    slow.next({ slow: 's' })
    slow.complete()

    expect(receivedBeforeSlow).toStrictEqual([])
    expect(received).toStrictEqual([{ slow: 's', fast: 'f' }])
    expect(loaders.map((loader) => loader.requestedLanguages)).toStrictEqual([['de'], ['de']])
  })
})
