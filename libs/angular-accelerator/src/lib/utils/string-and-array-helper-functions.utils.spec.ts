import {
  findEntryWithKeyword,
  removeKeyword,
  searchPrefixWithSpecialChars,
} from './string-and-array-helper-functions.utils'

describe('findEntryWithKeyword', () => {
  it('should find the entry containing the keyword', () => {
    expect(findEntryWithKeyword(['entry1', 'entry2', 'keywordEntry'], 'keyword')).toBe('keywordEntry')
    expect(findEntryWithKeyword(['entry1', 'entry2', 'entry3'], 'keyword')).toBeNull()
    expect(findEntryWithKeyword(undefined, 'keyword')).toBeNull()
  })
})

describe('removeKeyword', () => {
  it('should remove the keyword and trailing details from the input string', () => {
    expect(removeKeyword('/onecx-mgmt-page/keyword/123', 'keyword')).toBe('/onecx-mgmt-page')
    expect(removeKeyword('/onecx-mgmt-page/keyword/123/', 'keyword')).toBe('/onecx-mgmt-page')
    expect(removeKeyword('/onecx-mgmt-page/search/123', 'keyword')).toBe('/onecx-mgmt-page/search/123')
  })

  it.each([
    [
      'given input and keyword with a dot when the dot is literal then only that exact segment is removed',
      '/a/x.c/rest',
      'x.c',
      '/a',
    ],
    [
      'given input without the literal keyword when the keyword contains a dot then the input is returned unchanged',
      '/a/xbc/rest',
      'x.c',
      '/a/xbc/rest',
    ],
    [
      'given keyword with an opening parenthesis when removing the keyword then no error is thrown',
      '/a/(b/rest',
      '(b',
      '/a',
    ],
    [
      'given input with a double slash before the keyword when removing the keyword then the trailing slash is removed',
      '/a//keyword/rest',
      'keyword',
      '/a',
    ],
  ])('%s', (_title, input, keyword, expected) => {
    expect(removeKeyword(input, keyword)).toBe(expected)
  })

  describe('searchPrefixWithSpecialChars', () => {
    it('given no string starting with the prefix followed by ? or # when searching then null is returned', () => {
      expect(searchPrefixWithSpecialChars(['test case', 'other?x'], 'test')).toBeNull()
    })

    it('should return the latest string starting with the prefix followed by ? or #', () => {
      const exampleUrls1 = ['onecx-mgmt-page?id', 'onecx-mgmt-page#id', 'ibt-order-mgmt-page#id']
      const exampleUrls2 = ['onecx-mgmt-page#id', 'onecx-mgmt-page#id', 'onecx-mgmt-page?id']
      const prefix = 'onecx-mgmt-page'
      const expected1 = 'onecx-mgmt-page#id'
      const expected2 = 'onecx-mgmt-page?id'
      expect(searchPrefixWithSpecialChars(exampleUrls1, prefix)).toEqual(expected1)
      expect(searchPrefixWithSpecialChars(exampleUrls2, prefix)).toEqual(expected2)
    })

    it('should return the latest string of an array starting with the prefix followed by ? or #', () => {
      const strings = ['test?case', 'test#case', 'test case', 'example?test', 'example#test']
      const prefix = 'test'
      const expected = 'test#case'
      expect(searchPrefixWithSpecialChars(strings, prefix)).toEqual(expected)
    })
  })
})
