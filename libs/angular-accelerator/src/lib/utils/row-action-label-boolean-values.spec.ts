import { getRowLabelFromFields } from './row-action-label.utils'

describe('row-action-label boolean values', () => {
  it('should skip boolean values instead of using them as a label', () => {
    expect(getRowLabelFromFields({ id: 'r1', active: true, name: 'N' }, ['active', 'name'])).toBe('N')
  })

  it('should return an empty string if the only candidate value is a boolean', () => {
    expect(getRowLabelFromFields({ id: 'r1', active: true }, ['active'])).toBe('')
    expect(getRowLabelFromFields({ id: 'r1', active: false }, ['active'])).toBe('')
  })
})
