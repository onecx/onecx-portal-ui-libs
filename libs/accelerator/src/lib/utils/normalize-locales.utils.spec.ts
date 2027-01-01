import { normalizeLocales } from './normalize-locales.utils'

describe('normalizeLocales', () => {
  it('given no locales, when they are normalized, then the result is empty', () => {
    expect(normalizeLocales(undefined)).toEqual([])
  })

  it('given an empty list, when it is normalized, then the result is empty', () => {
    expect(normalizeLocales([])).toEqual([])
  })

  it('given regional locales, when they are normalized, then each is followed by its language', () => {
    expect(normalizeLocales(['en-US', 'fr-FR'])).toEqual(['en-US', 'en', 'fr-FR', 'fr'])
  })

  it('given a locale with an underscore, when it is normalized, then its language follows it', () => {
    expect(normalizeLocales(['en_US'])).toEqual(['en_US', 'en'])
  })

  it('given plain languages, when they are normalized, then the list is unchanged', () => {
    expect(normalizeLocales(['en', 'fr'])).toEqual(['en', 'fr'])
  })

  it('given two regions of one language, when they are normalized, then the language appears once', () => {
    expect(normalizeLocales(['en-US', 'en-GB'])).toEqual(['en-US', 'en', 'en-GB'])
  })

  it('given a repeated locale, when the list is normalized, then the locale appears once', () => {
    expect(normalizeLocales(['en-US', 'en-US'])).toEqual(['en-US', 'en'])
  })

  it('given a regional locale and its language, when they are normalized, then the language appears once', () => {
    expect(normalizeLocales(['de-DE', 'de'])).toEqual(['de-DE', 'de'])
  })

  it('given a language listed after another locale, when normalized, then it keeps the position given by the caller', () => {
    expect(normalizeLocales(['de-DE', 'fr', 'de'])).toEqual(['de-DE', 'fr', 'de'])
  })
})
