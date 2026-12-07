import {
  contrastRatio,
  ensureGraphicsContrast,
  getThemeColor,
  MIN_GRAPHICS_CONTRAST,
  parseColor,
  Rgb,
} from './diagram-contrast-utils'

describe('diagram-contrast-utils', () => {
  describe('parseColor', () => {
    it('should parse short and long hex colors', () => {
      expect(parseColor('#fff')).toEqual([255, 255, 255])
      expect(parseColor('#1E1e1e')).toEqual([30, 30, 30])
    })

    it('should parse hex colors with alpha and ignore the alpha channel', () => {
      expect(parseColor('#f008')).toEqual([255, 0, 0])
      expect(parseColor('#1e1e1e80')).toEqual([30, 30, 30])
    })

    it('should parse rgb and rgba colors', () => {
      expect(parseColor('rgb(1, 2, 3)')).toEqual([1, 2, 3])
      expect(parseColor('rgba(10 20 30 / 50%)')).toEqual([10, 20, 30])
    })

    it('should return undefined for other formats', () => {
      expect(parseColor('red')).toBeUndefined()
      expect(parseColor('')).toBeUndefined()
      expect(parseColor('#12345')).toBeUndefined()
    })
  })

  describe('contrastRatio', () => {
    it('should follow the WCAG formula', () => {
      expect(contrastRatio([0, 0, 0], [255, 255, 255])).toBeCloseTo(21)
      expect(contrastRatio([255, 255, 255], [0, 0, 0])).toBeCloseTo(21)
      expect(contrastRatio([118, 118, 118], [255, 255, 255])).toBeCloseTo(4.54, 2)
    })
  })

  describe('ensureGraphicsContrast', () => {
    it('should keep colors that already reach 3:1', () => {
      expect(ensureGraphicsContrast('#0000ff', '#ffffff', '#000000')).toBe('#0000ff')
    })

    it('should mix too light colors towards the contrast color until they reach 3:1', () => {
      const result = ensureGraphicsContrast('#6efa96', '#ffffff', '#212529')

      expect(result).toMatch(/^rgb\(/)
      expect(contrastRatio(parseColor(result) as Rgb, [255, 255, 255])).toBeGreaterThanOrEqual(MIN_GRAPHICS_CONTRAST)
    })

    it('should stop after fully mixing when the contrast color cannot reach 3:1', () => {
      const bg = '#ffffff'
      const mixed = (empty: string, towards: string) => parseColor(ensureGraphicsContrast(bg, empty, towards)) as Rgb
      expect(ensureGraphicsContrast(bg, bg, '#eeeeee')).toBe('rgb(238, 238, 238)')
      expect(ensureGraphicsContrast('red', bg, '#000000')).toBe('red')
      const ratios = [mixed('', '#000000'), mixed(bg, '')].map((c) => contrastRatio(c, [255, 255, 255]))
      expect(ratios.every((r) => r >= MIN_GRAPHICS_CONTRAST)).toBe(true)
    })
  })

  describe('getThemeColor', () => {
    it('should read a trimmed theme variable', () => {
      document.documentElement.style.setProperty('--content-bg-color', ' #123456 ')
      expect(getThemeColor('--content-bg-color')).toBe('#123456')
      document.documentElement.style.removeProperty('--content-bg-color')
      expect(getThemeColor('--content-bg-color')).toBe('')
    })
  })
})
