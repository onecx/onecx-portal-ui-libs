import { TestBed } from '@angular/core/testing'
import { Theme } from '@onecx/integration-interface'
import defaultThemeVariables from '../preset/default-theme-variables'
import { warnOnLowThemeContrast } from '../utils/theme-contrast'
import { setupThemeConfig, theme } from './theme-config.service.test-helpers'

// pass-through: the real guard runs, the tests observe which themes it is asked to check
vi.mock('../utils/theme-contrast', async () => {
  const actual = await vi.importActual<typeof import('../utils/theme-contrast')>('../utils/theme-contrast')
  return { ...actual, warnOnLowThemeContrast: vi.fn(actual.warnOnLowThemeContrast) }
})
const guard = vi.mocked(warnOnLowThemeContrast)

// #cccccc and #eeeeee on a light content background are far below the 4.5:1 text threshold
const lowContrast = (id: string, textColor: string): Theme => ({
  id,
  properties: {
    general: { 'primary-color': '#274b5f', 'text-color': textColor, 'content-bg-color': '#ffffff' },
  },
})
const failingTheme = lowContrast('low-contrast-theme', '#cccccc')

describe('ThemeConfigService contrast guard', () => {
  beforeEach(() => {
    guard.mockClear()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    TestBed.resetTestingModule()
  })

  it('given dev mode, when a theme is published, then it is applied and checked against the default variables', async () => {
    const { publish } = setupThemeConfig({ isAdvancedTheming: true })

    const config = await publish(failingTheme)

    expect(config).toHaveProperty('theme.preset.semantic.primary.500', '#274b5f')
    expect(guard).toHaveBeenCalledWith(failingTheme.properties, defaultThemeVariables)
  })

  it('given the default theme variables, when a theme is checked, then it has no findings', async () => {
    const { publish } = setupThemeConfig({ isAdvancedTheming: true })

    await publish(theme)

    expect(guard).toHaveReturnedWith([])
  })

  it('given production mode, when a theme is published, then it is applied without a check', async () => {
    const { publish } = setupThemeConfig({ isAdvancedTheming: true })
    vi.stubGlobal('ngDevMode', false)

    const config = await publish(failingTheme)

    expect(config).toHaveProperty('theme.preset.semantic.primary.500', '#274b5f')
    expect(guard).not.toHaveBeenCalled()
  })

  it('given a reported theme, when the same theme is published again, then it is not checked again', async () => {
    const { publish } = setupThemeConfig({ isAdvancedTheming: true })
    await publish(failingTheme)

    await publish(failingTheme)

    expect(guard).toHaveBeenCalledTimes(1)
  })

  it('given a reported theme, when another failing theme is published, then that one is checked too', async () => {
    const { publish } = setupThemeConfig({ isAdvancedTheming: true })
    await publish(failingTheme)

    await publish(lowContrast('other-low-contrast-theme', '#eeeeee'))

    expect(guard).toHaveBeenCalledTimes(2)
  })

  it('given a clean theme after a reported one, when the reported one returns, then it is checked again', async () => {
    const { publish } = setupThemeConfig({ isAdvancedTheming: true })
    await publish(failingTheme)
    await publish(theme)

    await publish(failingTheme)

    expect(guard).toHaveBeenCalledTimes(3)
  })

  it('given a failing guard, when the same theme is published again, then it is checked again', async () => {
    guard.mockImplementationOnce(() => {
      throw new Error('guard broken')
    })
    const { publish } = setupThemeConfig({ isAdvancedTheming: true })
    await publish(failingTheme)

    await publish(failingTheme)

    expect(guard).toHaveBeenCalledTimes(2)
  })

  it('given a failing guard, when a theme is published, then it is still applied', async () => {
    guard.mockImplementationOnce(() => {
      throw new Error('guard broken')
    })
    const { publish } = setupThemeConfig({ isAdvancedTheming: true })

    const config = await publish(failingTheme)

    expect(config).toHaveProperty('theme.preset.semantic.primary.500', '#274b5f')
  })

  it('given a failed check, when another theme is published, then that one is checked', async () => {
    guard.mockImplementationOnce(() => {
      throw new Error('guard broken')
    })
    const { publish } = setupThemeConfig({ isAdvancedTheming: true })
    await publish(failingTheme)
    const other = lowContrast('other-low-contrast-theme', '#eeeeee')

    await publish(other)

    expect(guard).toHaveBeenLastCalledWith(other.properties, defaultThemeVariables)
  })
})
