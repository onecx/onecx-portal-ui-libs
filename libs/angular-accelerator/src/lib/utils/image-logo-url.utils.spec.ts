import { ImageLogoUrlUtils } from './image-logo-url.utils'

describe('ImageLogoUrlUtils', () => {
  describe('createLogoUrl', () => {
    it('given a relative path starting with "http", when creating a logo url, then returns the prefixed path', () => {
      expect(ImageLogoUrlUtils.createLogoUrl('/api/', 'httpdocs/logo.png')).toBe('/api/httpdocs/logo.png')
    })

    it('given a relative path, when creating a logo url, then returns the prefixed path', () => {
      expect(ImageLogoUrlUtils.createLogoUrl('/api/', 'logo.png')).toBe('/api/logo.png')
    })

    it('given an https url, when creating a logo url, then returns the url unchanged', () => {
      expect(ImageLogoUrlUtils.createLogoUrl('/api/', 'https://cdn.example.org/logo.png')).toBe(
        'https://cdn.example.org/logo.png'
      )
    })

    it('given an http url, when creating a logo url, then returns the url unchanged', () => {
      expect(ImageLogoUrlUtils.createLogoUrl('/api/', 'http://x/y.png')).toBe('http://x/y.png')
    })

    it('given an undefined url, when creating a logo url, then returns undefined', () => {
      expect(ImageLogoUrlUtils.createLogoUrl('/api/', undefined)).toBeUndefined()
    })

    it('given an empty url, when creating a logo url, then returns an empty string', () => {
      expect(ImageLogoUrlUtils.createLogoUrl('/api/', '')).toBe('')
    })
  })
})
