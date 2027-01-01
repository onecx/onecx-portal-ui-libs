import { TestBed } from '@angular/core/testing'
import { ThemeService } from '@onecx/angular-integration-interface'
import { provideAppStateServiceMock } from '@onecx/angular-integration-interface/mocks'
import { OverrideType, ThemeOverride } from '@onecx/integration-interface'
import { Base } from '@openng/optimus-ui/base'
import { Optimus } from '@openng/optimus-ui/config'
import { UseStyle } from '@openng/optimus-ui/usestyle'
import { Theme as StyledTheme } from '@openng/optimus-ui-styled'
import defaultThemeVariables from '../preset/default-theme-variables'
import { CustomUseStyle } from './custom-use-style.service'
import { IS_ADVANCED_THEMING, provideThemeConfigService } from './theme-config.service'
import { settle, setupThemeConfig, theme } from './theme-config.service.test-helpers'

const primary = 'theme.preset.semantic.primary.500'
const topbarColor = 'theme.preset.semantic.extend.onecx.topbar.bg.color'
const menuColor = 'theme.preset.semantic.extend.onecx.menu.text.color'

const optimus = (value: string): ThemeOverride => ({ type: OverrideType.OPTIMUS, value })
const blueOverride = optimus(
  '{"semantic":{"primary":{"500":"#3b82f6"},"extend":{"onecx":{"topbar":{"bg":{"color":"#3b82f6"}}}}}}'
)

describe('ThemeConfigService', () => {
  afterEach(() => {
    TestBed.resetTestingModule()
  })

  it('given a theme, when it is published, then Optimus receives its colours without a dark mode', async () => {
    const { publish } = setupThemeConfig({ isAdvancedTheming: true })

    const config = await publish(theme)

    expect(config).toHaveProperty(primary, '#274b5f')
    expect(config).toHaveProperty(topbarColor, defaultThemeVariables.topbar.topbarBgColor)
    expect(config).toHaveProperty('theme.options', { darkModeSelector: false })
  })

  it('given advanced theming, when a theme with an Optimus override is published, then the override is applied', async () => {
    const { publish } = setupThemeConfig({ isAdvancedTheming: true })

    const config = await publish({ ...theme, overrides: [blueOverride] })

    expect(config).toHaveProperty(primary, '#3b82f6')
    expect(config).toHaveProperty(topbarColor, '#3b82f6')
  })

  it('given no advanced theming, when a theme with an Optimus override is published, then it is ignored', async () => {
    const { publish } = setupThemeConfig({ isAdvancedTheming: false })

    const config = await publish({ ...theme, overrides: [blueOverride] })

    expect(config).toHaveProperty(primary, '#274b5f')
    expect(config).toHaveProperty(topbarColor, defaultThemeVariables.topbar.topbarBgColor)
  })

  it('given several overrides, when the theme is published, then later values win over earlier ones', async () => {
    const { publish } = setupThemeConfig({ isAdvancedTheming: true })
    const overrides = [
      optimus(
        '{"semantic":{"primary":{"500":"#ff1e00"},"extend":{"onecx":{"topbar":{"bg":{"color":"#ff1e00"}},"menu":{"text":{"color":"#ff1e00"}}}}}}'
      ),
      optimus('{"semantic":{"primary":{"500":"#ffea00"},"extend":{"onecx":{"topbar":{"bg":{"color":"#ffea00"}}}}}}'),
      optimus('{"semantic":{"primary":{"500":"#04ff00"}}}'),
    ]

    const config = await publish({ ...theme, overrides })

    expect(config).toHaveProperty(menuColor, '#ff1e00')
    expect(config).toHaveProperty(topbarColor, '#ffea00')
    expect(config).toHaveProperty(primary, '#04ff00')
  })

  it('given an override of another type, when the theme is published, then only Optimus overrides are applied', async () => {
    const { publish } = setupThemeConfig({ isAdvancedTheming: true })
    const cssOverride = { type: OverrideType.CSS, value: '{"semantic":{"primary":{"500":"#04ff00"}}}' }

    const config = await publish({ ...theme, overrides: [blueOverride, cssOverride] })

    expect(config).toHaveProperty(primary, '#3b82f6')
  })

  it('given an override without a value, when the theme is published, then it is skipped', async () => {
    const { publish } = setupThemeConfig({ isAdvancedTheming: true })
    const withoutOverride = await publish(theme)

    const config = await publish({ ...theme, overrides: [optimus('')] })

    expect(config).toEqual(withoutOverride)
  })

  // a theme editor that stores a cleared override as the JSON text null
  it('given an override with the JSON value null, when the theme is published, then the theme stays as it is', async () => {
    const { publish } = setupThemeConfig({ isAdvancedTheming: true })
    const withoutOverride = await publish(theme)

    const config = await publish({ ...theme, overrides: [optimus('null')] })

    expect(config).toEqual(withoutOverride)
  })
})

describe('provideThemeConfigService', () => {
  const configure = (providers = provideThemeConfigService()) => {
    TestBed.configureTestingModule({
      providers: [provideAppStateServiceMock(), providers],
    })
  }

  afterEach(() => {
    TestBed.resetTestingModule()
  })

  it('given no argument, when advanced theming is injected, then it is off', () => {
    configure()

    expect(TestBed.inject(IS_ADVANCED_THEMING)).toBe(false)
  })

  it('given advanced theming is requested, when it is injected, then it is on', () => {
    configure(provideThemeConfigService(true))

    expect(TestBed.inject(IS_ADVANCED_THEMING)).toBe(true)
  })

  it('given the providers, when a theme is published, then it is applied without injecting the service', async () => {
    configure()
    const applied = vi.spyOn(TestBed.inject(Optimus), 'setThemeConfig')

    await TestBed.inject(ThemeService).currentTheme$.publish(theme)
    await settle()

    await vi.waitFor(() => expect(applied).toHaveBeenCalled())
  })

  it('given the providers, when styles are used by Optimus, then the scoping implementation is provided', () => {
    configure()

    expect(TestBed.inject(UseStyle)).toBeInstanceOf(CustomUseStyle)
  })

  it.each([
    ['component styles', StyledTheme],
    ['base styles', Base],
  ])('given loaded %s, when the providers are created again, then they are loaded anew', (_, registry) => {
    registry.setLoadedStyleName('button')

    provideThemeConfigService()

    expect(registry.isStyleNameLoaded('button')).toBe(false)
  })
})
