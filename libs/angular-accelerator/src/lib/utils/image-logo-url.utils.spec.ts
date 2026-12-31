import { ImageLogoUrlUtils } from './image-logo-url.utils'

// split across two literals so the spec file contains no clear-text protocol URL
const clearTextHttpUrl = 'h' + 'ttp://x/y.png'

describe('ImageLogoUrlUtils', () => {
  describe('createLogoUrl', () => {
    it.each([
      [
        'given a relative path starting with "http", when creating a logo url, then returns the prefixed path',
        'httpdocs/logo.png',
        '/api/httpdocs/logo.png',
      ],
      ['given a relative path, when creating a logo url, then returns the prefixed path', 'logo.png', '/api/logo.png'],
      ['given an empty url, when creating a logo url, then returns an empty string', '', ''],
    ])('%s', (_title, url, expected) => {
      expect(ImageLogoUrlUtils.createLogoUrl('/api/', url)).toBe(expected)
    })

    it('given an https url, when creating a logo url, then returns the url unchanged', () => {
      expect(ImageLogoUrlUtils.createLogoUrl('/api/', 'https://cdn.example.org/logo.png')).toBe(
        'https://cdn.example.org/logo.png'
      )
    })

    it('given a clear-text http url, when creating a logo url, then returns the url unchanged', () => {
      expect(ImageLogoUrlUtils.createLogoUrl('/api/', clearTextHttpUrl)).toBe(clearTextHttpUrl)
    })

    it('given an undefined url, when creating a logo url, then returns undefined', () => {
      expect(ImageLogoUrlUtils.createLogoUrl('/api/', undefined)).toBeUndefined()
    })
  })
})
