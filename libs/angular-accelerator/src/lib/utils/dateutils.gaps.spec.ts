import { LOCALE_ID } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { DateUtils } from './dateutils'

const dateUtilsFor = (locale: string) => {
  TestBed.configureTestingModule({ providers: [{ provide: LOCALE_ID, useValue: locale }] })
  return TestBed.inject(DateUtils)
}

describe('DateUtils.localizedDate', () => {
  const date = new Date(2024, 0, 2, 15, 4, 5)

  it('given a Date, when formatting, then date and time are shown for the app locale', () => {
    const text = dateUtilsFor('en').localizedDate(date)

    expect(text).toMatch(/^Jan 02, 2024, 3:04:05\sPM$/)
  })

  it('given another app locale, when formatting, then that locale is used', () => {
    const text = dateUtilsFor('de').localizedDate(date)

    expect(text).toBe('02. Jan. 2024, 15:04:05')
  })

  it('given an ISO text, when formatting, then the result equals that of the same Date', () => {
    const dateUtils = dateUtilsFor('en')

    const text = dateUtils.localizedDate('2024-01-02T15:04:05')

    expect(text).toBe(dateUtils.localizedDate(date))
  })

  it('given a timestamp, when formatting, then the result equals that of the same Date', () => {
    const dateUtils = dateUtilsFor('en')

    const text = dateUtils.localizedDate(date.getTime())

    expect(text).toBe(dateUtils.localizedDate(date))
  })

  it('given no date, when formatting, then an empty text is returned', () => {
    const text = dateUtilsFor('en').localizedDate(undefined)

    expect(text).toBe('')
  })
})
