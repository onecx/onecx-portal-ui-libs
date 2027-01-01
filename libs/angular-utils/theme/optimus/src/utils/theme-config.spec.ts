import ThemeConfig from './theme-config'
import { createPalette, standardColorAdjustment } from './create-color-palette'
import { contrastRatio } from './focus-ring'

const themeVariables = {
  general: {
    'primary-color': '#ababab',
  },
  font: {
    'font-size': '14px',
  },
  topbar: {},
  sidebar: {},
}

describe('ThemeConfig', () => {
  it('should generate config object with normalized variables', () => {
    const themeConfig = new ThemeConfig(themeVariables)

    const result = themeConfig.getConfig()
    expect(contrastRatio(result['semantic'].extend.onecx.focus.ring.color, '#ffffff')).toBeGreaterThanOrEqual(3)
    expect(result['semantic'].extend.onecx).toEqual({
      primary: { color: '#ababab' },
      font: { size: '14px' },
      focus: {
        ring: {
          color: expect.stringMatching(/^#[0-9a-f]{6}$/),
          inverse: { color: expect.stringMatching(/^#[0-9a-f]{6}$/) },
        },
      },
    })
  })

  it('should resolve the focus ring colour with at least 3:1 contrast for the theme colours', () => {
    const themeConfig = new ThemeConfig({
      ...themeVariables,
      general: { 'primary-color': '#ffe066', 'content-bg-color': '#ffffff', 'body-bg-color': '#f7f7f7' },
      topbar: { 'topbar-bg-color': '#0D3650' },
    })

    const result = themeConfig.getConfig()
    const ring = result['semantic'].focus.ring.color as string
    expect(ring).toBe(result['semantic'].extend.onecx.focus.ring.color)
    expect(contrastRatio(ring, '#ffffff')).toBeGreaterThanOrEqual(3)
    expect(contrastRatio(ring, '#f7f7f7')).toBeGreaterThanOrEqual(3)
    expect(contrastRatio(result['semantic'].extend.onecx.focus.ring.inverse.color, '#0D3650')).toBeGreaterThanOrEqual(3)
  })

  it('given a primary colour, when the config is built, then the primary palette is generated from it', () => {
    const result = new ThemeConfig(themeVariables).getConfig()

    expect(result['semantic'].primary).toEqual(createPalette('#ababab', standardColorAdjustment))
    expect(result['semantic'].primary).toHaveProperty('500', '#ababab')
  })

  it('given a primary colour, when the config is built, then the light color scheme uses the same palette', () => {
    const result = new ThemeConfig(themeVariables).getConfig()

    expect(result['semantic'].colorScheme.light.primary).toEqual(result['semantic'].primary)
  })

  it('given a variable in the font and the general section, when the config is built, then the general value wins', () => {
    const themeConfig = new ThemeConfig({
      ...themeVariables,
      font: { 'text-color': '#111111' },
      general: { 'primary-color': '#ababab', 'text-color': '#222222' },
    })

    const result = themeConfig.getConfig()

    expect(result['semantic'].extend.onecx.text.color).toBe('#222222')
  })

  it('given a kebab-case variable, when the config is built, then it is nested by its words', () => {
    const themeConfig = new ThemeConfig({ ...themeVariables, topbar: { 'topbar-bg-color': '#0d3650' } })

    const result = themeConfig.getConfig()

    expect(result['semantic'].extend.onecx.topbar.bg.color).toBe('#0d3650')
  })

  it('given a section other than general, font, topbar and sidebar, when the config is built, then it is left out', () => {
    const themeConfig = new ThemeConfig({ ...themeVariables, footer: { 'footer-color': '#333333' } })

    const result = themeConfig.getConfig()

    expect(result['semantic'].extend.onecx).not.toHaveProperty('footer')
  })

  it('given only the general section, when the config is built, then it holds the general values and the palette', () => {
    const themeConfig = new ThemeConfig({ general: { 'primary-color': '#ababab' } })

    const result = themeConfig.getConfig()

    expect(result['semantic'].extend.onecx.primary.color).toBe('#ababab')
    expect(result['semantic'].primary).toHaveProperty('500', '#ababab')
  })

  it.each(['content-bg-color', 'body-bg-color'])(
    'given a %s close to the primary colour, when the config is built, then the focus ring contrasts with it',
    (variable) => {
      const themeConfig = new ThemeConfig({ general: { 'primary-color': '#666666', [variable]: '#777777' } })

      const result = themeConfig.getConfig()

      expect(contrastRatio(result['semantic'].focus.ring.color, '#777777')).toBeGreaterThanOrEqual(3)
    }
  )

  it('given a light top bar, when the config is built, then the inverse focus ring contrasts with it', () => {
    const themeConfig = new ThemeConfig({ ...themeVariables, topbar: { 'topbar-bg-color': '#ffffff' } })

    const result = themeConfig.getConfig()

    expect(contrastRatio(result['semantic'].extend.onecx.focus.ring.inverse.color, '#ffffff')).toBeGreaterThanOrEqual(3)
  })

  it('given a sidebar variable, when the config is built, then it is part of the OneCX variables', () => {
    const themeConfig = new ThemeConfig({ ...themeVariables, sidebar: { 'menu-color': '#333333' } })

    const result = themeConfig.getConfig()

    expect(result['semantic'].extend.onecx.menu.color).toBe('#333333')
  })
})
