import { removeKeyword, searchPrefixWithSpecialChars } from './string-and-array-helper-functions.utils'

describe('removeKeyword', () => {
  it('given a path ending with a slash and without the keyword, when removing, then the slash is removed', () => {
    const result = removeKeyword('/onecx-mgmt-page/', 'keyword')

    expect(result).toBe('/onecx-mgmt-page')
  })
})

describe('searchPrefixWithSpecialChars', () => {
  it('given no text with the prefix, when searching, then null is returned', () => {
    const result = searchPrefixWithSpecialChars(['other?id', 'another#id'], 'onecx-mgmt-page')

    expect(result).toBeNull()
  })

  it('given the only match as first text, when searching, then it is returned', () => {
    const result = searchPrefixWithSpecialChars(['onecx-mgmt-page?id', 'other'], 'onecx-mgmt-page')

    expect(result).toBe('onecx-mgmt-page?id')
  })
})
