import { contrastRatio, ensureGraphicsContrast, MIN_GRAPHICS_CONTRAST, parseColor, Rgb } from './diagram-contrast-utils'

describe('diagram-contrast-utils graphics contrast', () => {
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

  it('should still reach 3:1 when only one theme color cannot be parsed', () => {
    /* A background that needs darkening, a mid-tone background, and a dark background whose contrast color must not fall back to black. */
    const light = parseColor(ensureGraphicsContrast('#f8f9fa', '', '#212529')) as Rgb
    const midTone = parseColor(ensureGraphicsContrast('#808080', '#808080', '')) as Rgb
    const dark = parseColor(ensureGraphicsContrast('#212529', '#212529', '')) as Rgb
    expect(contrastRatio(light, [255, 255, 255])).toBeGreaterThanOrEqual(MIN_GRAPHICS_CONTRAST)
    expect(contrastRatio(midTone, [128, 128, 128])).toBeGreaterThanOrEqual(MIN_GRAPHICS_CONTRAST)
    expect(contrastRatio(dark, [33, 37, 41])).toBeGreaterThanOrEqual(MIN_GRAPHICS_CONTRAST)
  })

  it('given a mid-tone background, when the contrast color cannot be parsed, then the colors stay distinguishable from it', () => {
    /* The channel-wise inverse of #808080 is itself, so the fallback target must be black or white instead. */
    const background = parseColor('#808080') as Rgb
    const unparsableTowards = parseColor(ensureGraphicsContrast('#6b7280', '#808080', '')) as Rgb
    const unparsableBackground = parseColor(ensureGraphicsContrast('#6b7280', '', '')) as Rgb

    expect(unparsableTowards).not.toEqual(background)
    expect(contrastRatio(unparsableTowards, background)).toBeGreaterThanOrEqual(MIN_GRAPHICS_CONTRAST)
    expect(contrastRatio(unparsableBackground, [255, 255, 255])).toBeGreaterThanOrEqual(MIN_GRAPHICS_CONTRAST)
  })
})
