import { buildSearchCriteria } from './criteria.utils'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type DatePickerLike = any

const datePicker = (name: string, showTime?: boolean): DatePickerLike => ({
  name: () => name,
  showTime,
})

describe('buildSearchCriteria', () => {
  const day = new Date('2024-03-10T12:30:00Z')

  it('should keep null values by default', () => {
    expect(buildSearchCriteria({ a: 1, b: null }, [], {})).toEqual({ a: 1, b: null })
  })

  it('should drop null values when removeNullValues is set', () => {
    expect(buildSearchCriteria({ a: 1, b: null }, [], { removeNullValues: true })).toEqual({ a: 1 })
  })

  it('should keep undefined values when removeNullValues is set', () => {
    expect(buildSearchCriteria({ a: undefined }, [], { removeNullValues: true })).toEqual({})
  })

  it('should normalise a plain date to UTC midnight without timezone drift', () => {
    expect(buildSearchCriteria({ when: day }, [], {})).toEqual({ when: new Date('2024-03-10T00:00:00.000Z') })
  })

  it('should leave the date untouched when the picker shows the time', () => {
    const result = buildSearchCriteria({ when: day }, [datePicker('when', true)], {})
    expect(result).toEqual({ when: day })
  })

  it('should look up the picker by the form key', () => {
    const pickers = [datePicker('other', true), datePicker('when', true)]
    expect(buildSearchCriteria({ when: day }, pickers, {})).toEqual({ when: day })
  })

  it('should normalise the date when no picker matches the key', () => {
    const result = buildSearchCriteria({ when: day }, [datePicker('unrelated')], {})
    expect(result).toEqual({ when: new Date('2024-03-10T00:00:00.000Z') })
  })

  it('should pass non-date values through untouched', () => {
    expect(buildSearchCriteria({ text: 'abc', n: 5 }, [], {})).toEqual({ text: 'abc', n: 5 })
  })
})