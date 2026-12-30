import defaultThemeVariables from '../preset/default-theme-variables'
import { CustomPreset } from '../preset/custom-preset'
import { contrastRatio } from './focus-ring'
import {
  MIN_ICON_CONTRAST,
  MIN_TEXT_CONTRAST,
  THEME_COLOR_PAIRS,
  ThemeColorPair,
  checkThemeContrast,
  warnOnLowThemeContrast,
} from './theme-contrast'

/*
 * axe-core cannot evaluate these pairs in jsdom (no resolved CSS custom properties), the declared theme
 * variables are therefore checked directly.
 */
describe('theme contrast guard', () => {
  const defaults = defaultThemeVariables as any

  it('should declare pairs that all resolve in the default theme', () => {
    const resolvable = THEME_COLOR_PAIRS.filter((pair) => {
      const [fgSection, fgName] = pair.foreground.split('.')
      const [bgSection, bgName] = pair.background.split('.')
      return defaults[fgSection]?.[fgName] && defaults[bgSection]?.[bgName]
    })
    expect(resolvable).toHaveLength(THEME_COLOR_PAIRS.length)
  })

  describe.each(THEME_COLOR_PAIRS.map((pair) => [pair.name, pair] as const))('default pair "%s"', (_name, pair) => {
    it('should reach the minimum contrast', () => {
      expect(checkThemeContrast(defaults, { pairs: [pair] })).toEqual([])
    })
  })

  it('should find no problem in the default theme', () => {
    expect(checkThemeContrast(defaults)).toEqual([])
  })

  it('should not accept the former default hover colours (1.21:1 and 2.17:1)', () => {
    const findings = checkThemeContrast(
      {
        sidebar: { menuItemHoverBgColor: '#d0021b' },
        general: { hoverBgColor: '#ad1457' },
        topbar: {},
      },
      { defaults }
    )
    expect(findings.map((f) => f.pair.name)).toEqual(['hovered content text', 'menu item hover text'])
    expect(findings.find((f) => f.pair.name === 'menu item hover text')?.ratio).toBeCloseTo(1.21, 1)
  })

  it('should read kebab-case theme DB variables and fall back to the defaults', () => {
    const findings = checkThemeContrast(
      { topbar: { 'topbar-bg-color': '#ffffff' }, general: {}, sidebar: {} },
      { defaults }
    )
    expect(findings.map((f) => f.pair.name)).toEqual(
      expect.arrayContaining(['top bar text', 'top bar item text', 'top bar icon'])
    )
    expect(findings.find((f) => f.pair.name === 'top bar icon')?.required).toBe(MIN_ICON_CONTRAST)
    expect(findings.find((f) => f.pair.name === 'top bar text')?.required).toBe(MIN_TEXT_CONTRAST)
  })

  it('should blend translucent colours over their backdrop', () => {
    const pair = THEME_COLOR_PAIRS.find((p) => p.name === 'active menu item text') as ThemeColorPair
    expect(
      checkThemeContrast(
        { sidebar: { menuActiveItemTextColor: '#515c66', menuActiveItemBgColor: 'rgba(0, 0, 0, 0.04)' } },
        { pairs: [pair], defaults }
      )
    ).toEqual([])
    expect(
      checkThemeContrast(
        { sidebar: { menuActiveItemTextColor: '#515c66', menuActiveItemBgColor: 'rgba(0, 0, 0, 0.6)' } },
        { pairs: [pair], defaults }
      )
    ).toHaveLength(1)
  })

  it('should treat rgb colours without alpha as opaque and blend #rrggbbaa', () => {
    const pair = THEME_COLOR_PAIRS.find((p) => p.name === 'active menu item text') as ThemeColorPair
    const check = (bg: string) =>
      checkThemeContrast(
        { sidebar: { menuActiveItemTextColor: '#515c66', menuActiveItemBgColor: bg } },
        { pairs: [pair], defaults }
      )
    expect(check('rgba(255, 255, 255)')).toEqual([])
    expect(check('rgb(255 255 255 / 50%)')).toEqual([])
    expect(check('#0000000a')).toEqual([])
    expect(check('#00000099')).toHaveLength(1)
  })

  it('should skip pairs with unparsable colours', () => {
    expect(checkThemeContrast({ general: { textColor: 'var(--foo)' } }, { defaults })).toEqual([])
  })

  describe('warnOnLowThemeContrast', () => {
    it('should warn once, listing the failing pairs, for a failing theme override', () => {
      const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => undefined)
      const findings = warnOnLowThemeContrast(
        { general: { 'text-color': '#cccccc', 'content-bg-color': '#ffffff' } },
        defaults
      )
      expect(findings.length).toBeGreaterThan(0)
      expect(warnSpy).toHaveBeenCalledTimes(1)
      expect(warnSpy.mock.calls[0][0]).toContain('content text')
      expect(warnSpy.mock.calls[0][0]).toContain('4.5:1')
      warnSpy.mockRestore()
    })

    it('should not warn for the default theme', () => {
      const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => undefined)
      expect(warnOnLowThemeContrast({}, defaults)).toEqual([])
      expect(warnSpy).not.toHaveBeenCalled()
      warnSpy.mockRestore()
    })
  })

  describe('preset tokens', () => {
    const preset = CustomPreset as any
    const light = preset.semantic.colorScheme.light

    const lookup = (root: any, path: string): unknown =>
      path.split('.').reduce<any>((node, segment) => node?.[segment], root)

    /** Resolves `{a.b.c}` references (light scheme first) until a color literal remains, see form-field-contrast.spec.ts */
    const resolve = (value: unknown, depth = 0): string => {
      if (typeof value !== 'string') throw new Error(`Token is not a string: ${String(value)}`)
      if (depth > 10) throw new Error(`Circular token reference: ${value}`)
      const reference = /^\{(.+)\}$/.exec(value)
      if (!reference) return value
      const target = lookup(light, reference[1]) ?? lookup(preset.semantic, reference[1])
      if (target === undefined) throw new Error(`Unresolvable token reference: ${value}`)
      return resolve(target, depth + 1)
    }

    it('should keep form field icons, text and placeholders readable on the form field background', () => {
      // resolve the actual background token instead of assuming a surface value
      const background = resolve(lookup(light, 'form.field.background'))
      expect(background).toMatch(/^#[0-9a-f]{6}$/i)
      expect(light.form.field.icon.color).toBe('{surface.400}')
      expect(contrastRatio(resolve(light.form.field.icon.color), background)).toBeGreaterThanOrEqual(MIN_ICON_CONTRAST)
      expect(light.form.field.placeholder.color).toBe('{surface.500}')
      expect(contrastRatio(resolve(light.form.field.placeholder.color), background)).toBeGreaterThanOrEqual(
        MIN_TEXT_CONTRAST
      )
      expect(light.form.field.color).toBe('{surface.700}')
      expect(contrastRatio(resolve(light.form.field.color), background)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST)
    })
  })
})
