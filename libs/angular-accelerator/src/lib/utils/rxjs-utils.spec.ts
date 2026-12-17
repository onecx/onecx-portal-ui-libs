import { orderAndMergeValuesByTimestamp, orderValuesByTimestamp } from './rxjs-utils'

describe('rxjs-utils', () => {
  describe('orderValuesByTimestamp', () => {
    it('should return the values sorted by descending timestamp', () => {
      expect(
        orderValuesByTimestamp([
          { timestamp: 1, value: 'old' },
          { timestamp: 3, value: 'newest' },
          { timestamp: 2, value: 'middle' },
        ])
      ).toEqual(['newest', 'middle', 'old'])
    })

    it('should return an empty array when there is nothing to order', () => {
      expect(orderValuesByTimestamp([])).toEqual([])
    })
  })

  describe('orderAndMergeValuesByTimestamp', () => {
    it('should merge the values in ascending timestamp order so later ones win', () => {
      expect(
        orderAndMergeValuesByTimestamp([
          { timestamp: 2, value: { b: 2 } },
          { timestamp: 1, value: { a: 1, b: 1 } },
        ])
      ).toEqual({ a: 1, b: 2 })
    })

    it('should merge a single value', () => {
      expect(orderAndMergeValuesByTimestamp([{ timestamp: 1, value: { only: true } }])).toEqual({ only: true })
    })
  })
})