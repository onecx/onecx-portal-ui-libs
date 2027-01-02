import { DatePicker } from '@openng/optimus-ui/datepicker'
import { BuildSearchCriteriaParameters, buildSearchCriteria } from './criteria.utils'

// buildSearchCriteria reads only name() and showTime of a DatePicker
const datePicker = (name: string, showTime?: boolean) => ({ name: () => name, showTime }) as unknown as DatePicker

const keepNull: BuildSearchCriteriaParameters = { removeNullValues: false }
const dropNull: BuildSearchCriteriaParameters = { removeNullValues: true }

describe('buildSearchCriteria', () => {
  const day = new Date(2024, 0, 2, 12, 30)
  const utcDay = new Date('2024-01-02T00:00:00.000Z')

  it('given a null value and removeNullValues, when building, then the entry is left out', () => {
    const result = buildSearchCriteria({ name: 'a', note: null }, [], dropNull)

    expect(result).toStrictEqual({ name: 'a' })
  })

  it('given an undefined value and removeNullValues, when building, then the entry is left out', () => {
    const result = buildSearchCriteria({ name: 'a', note: undefined }, [], dropNull)

    expect(result).toStrictEqual({ name: 'a' })
  })

  it('given a null value without removeNullValues, when building, then the entry is kept', () => {
    const result = buildSearchCriteria({ name: 'a', note: null }, [], keepNull)

    expect(result).toStrictEqual({ name: 'a', note: null })
  })

  it('given parameters without removeNullValues, when building, then null entries are kept', () => {
    // outside the typed contract: an untyped caller can omit the flag
    const parameters = {} as BuildSearchCriteriaParameters

    const result = buildSearchCriteria({ note: null }, [], parameters)

    expect(result).toStrictEqual({ note: null })
  })

  it('given a date of a picker without time, when building, then the same calendar day in UTC is returned', () => {
    const result = buildSearchCriteria({ day }, [datePicker('day')], keepNull)

    expect(result).toStrictEqual({ day: utcDay })
  })

  it('given a date of a picker with time, when building, then the date is unchanged', () => {
    const pickers = [datePicker('other'), datePicker('day', true)]

    const result = buildSearchCriteria({ day }, pickers, keepNull)

    expect(result).toStrictEqual({ day })
  })

  it('given only another picker shows the time, when building, then the date loses its time', () => {
    const pickers = [datePicker('other', true), datePicker('day', false)]

    const result = buildSearchCriteria({ day }, pickers, keepNull)

    expect(result).toStrictEqual({ day: utcDay })
  })

  it('given a date without any picker, when building, then the date loses its time', () => {
    const result = buildSearchCriteria({ day }, [], keepNull)

    expect(result).toStrictEqual({ day: utcDay })
  })

  it('given values which are not dates, when building, then they are unchanged', () => {
    const result = buildSearchCriteria({ text: 'abc', count: 0, flag: false }, [], dropNull)

    expect(result).toStrictEqual({ text: 'abc', count: 0, flag: false })
  })
})
