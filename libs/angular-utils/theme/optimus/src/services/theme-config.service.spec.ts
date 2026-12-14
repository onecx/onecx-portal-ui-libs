import { TestBed, fakeAsync, tick } from '@angular/core/testing'
import { IS_ADVANCED_THEMING, ThemeConfigService } from './theme-config.service'
import { ThemeService } from '@onecx/angular-integration-interface'
import { FakeTopic } from '@onecx/accelerator'
import { Optimus } from '@openng/optimus-ui/config'
import defaultThemeVariables from '../preset/default-theme-variables'
import { SKIP_STYLE_SCOPING } from '@onecx/angular-utils'
import { OverrideType, Theme, ThemeOverride } from '@onecx/integration-interface'

describe('ThemeConfigService', () => {
  const theme = {
    id: 'my-test-theme',
    properties: {
      general: {
        'primary-color': '#274b5f',
      },
      font: {},
      topbar: {},
      sidebar: {},
    },
  }

  beforeEach(() => {
    const themeServiceMock = {
      currentTheme$: new FakeTopic(),
    }

    TestBed.configureTestingModule({
      providers: [
        ThemeConfigService,
        { provide: IS_ADVANCED_THEMING, useValue: true },
        { provide: ThemeService, useValue: themeServiceMock },
        { provide: SKIP_STYLE_SCOPING, useValue: true },
      ],
    })
  })

  it('should be created', () => {
    expect(TestBed.inject(ThemeConfigService)).toBeTruthy()
  })

  it('should subscribe to currentThemeTopic$', fakeAsync(() => {
    const themeService = TestBed.inject(ThemeService)
    const spy = jest.spyOn(TestBed.inject(ThemeConfigService), 'applyThemeVariables')

    themeService.currentTheme$.publish(theme)
    tick(100)
    expect(spy).toHaveBeenCalledWith(theme)
  }))

  it('should represent old values in the new theme configuration', fakeAsync(() => {
    TestBed.inject(ThemeConfigService)
    const themeService = TestBed.inject(ThemeService)
    const optimus = TestBed.inject(Optimus)
    const spy = jest.spyOn(optimus, 'setThemeConfig')

    themeService.currentTheme$.publish(theme)
    tick(100)

    const args = spy.mock.calls.pop()
    expect((args?.[0] as any).theme.preset.semantic.primary['500']).toEqual(theme.properties.general['primary-color'])
    expect((args?.[0] as any).theme.preset.semantic.extend.onecx.topbar.bg.color).toEqual(
      defaultThemeVariables.topbar.topbarBgColor
    )
  }))

  const override: Array<ThemeOverride> = [
    {
      type: OverrideType.OPTIMUS,
      value: '{"semantic":{ "primary": {"500": "#3b82f6"},"extend":{"onecx":{"topbar": {"bg":{"color":"#3b82f6"}}}}}}',
    },
  ]

  it('should merge OPTIMUS override when IS_ADVANCED_THEMING is true', fakeAsync(() => {
    TestBed.inject(ThemeConfigService)
    const themeService = TestBed.inject(ThemeService)
    const optimus = TestBed.inject(Optimus)
    const spy = jest.spyOn(optimus, 'setThemeConfig')

    themeService.currentTheme$.publish({
      ...theme,
      overrides: override,
    })

    tick(100)

    expect(spy).toHaveBeenCalled()
    const callArg = spy.mock.calls.at(-1)?.[0] as any
    expect(callArg).toBeTruthy()

    const preset = callArg.theme.preset

    expect(preset.semantic.primary['500']).toEqual('#3b82f6')

    expect(preset.semantic.extend.onecx.topbar.bg.color).toEqual('#3b82f6')
  }))

  it('should not merge override when IS_ADVANCED_THEMING is false', fakeAsync(() => {
    TestBed.overrideProvider(IS_ADVANCED_THEMING, { useValue: false })
    TestBed.inject(ThemeConfigService)

    const themeService = TestBed.inject(ThemeService)
    const optimus = TestBed.inject(Optimus)
    const spy = jest.spyOn(optimus, 'setThemeConfig')

    themeService.currentTheme$.publish({
      ...theme,
      overrides: override,
    })

    tick(100)

    expect(spy).toHaveBeenCalled()
    const callArg = spy.mock.calls.at(-1)?.[0] as any
    expect(callArg).toBeTruthy()

    const preset = callArg.theme.preset

    expect(preset.semantic.primary['500']).toEqual(theme.properties.general['primary-color'])

    expect(preset.semantic.extend.onecx.topbar.bg.color).not.toEqual('#3b82f6')
  }))

  describe('contrast guard', () => {
    // #cccccc on the default content background is ~1.6:1, far below the 4.5:1 text threshold
    const lowContrastTheme: Theme = {
      id: 'low-contrast-theme',
      properties: {
        general: { 'primary-color': '#274b5f', 'text-color': '#cccccc', 'content-bg-color': '#ffffff' },
      },
    }

    // the guard warns through console.warn (the debug logger would need an enabled namespace);
    // isDevMode() is true under jest
    const warnSpy = () => jest.spyOn(console, 'warn').mockImplementation(() => undefined)

    it('should warn about a low contrast theme and still apply it', fakeAsync(() => {
      // instantiating the service registers its subscription to currentTheme$
      TestBed.inject(ThemeConfigService)
      const spy = warnSpy()
      const optimus = TestBed.inject(Optimus)
      const setThemeConfigSpy = jest.spyOn(optimus, 'setThemeConfig')

      // tick() also flushes the lazy import() that loads the guard module
      TestBed.inject(ThemeService).currentTheme$.publish(lowContrastTheme)
      tick(500)

      expect(spy).toHaveBeenCalledTimes(1)
      expect(spy.mock.calls[0][0]).toContain('content text')
      expect(setThemeConfigSpy).toHaveBeenCalled()
      const callArg = setThemeConfigSpy.mock.calls.at(-1)?.[0] as any
      expect(callArg.theme.preset.semantic.primary['500']).toBe(lowContrastTheme.properties.general['primary-color'])
      spy.mockRestore()
    }))

    it('should not warn for the default theme variables and still apply the theme', fakeAsync(() => {
      TestBed.inject(ThemeConfigService)
      const spy = warnSpy()
      const optimus = TestBed.inject(Optimus)
      const setThemeConfigSpy = jest.spyOn(optimus, 'setThemeConfig')

      TestBed.inject(ThemeService).currentTheme$.publish({ ...theme })
      tick(500)

      expect(spy).not.toHaveBeenCalled()
      expect(setThemeConfigSpy).toHaveBeenCalled()
      spy.mockRestore()
    }))

    // a second failing theme with a different id and different colour values
    const otherLowContrastTheme: Theme = {
      id: 'other-low-contrast-theme',
      properties: {
        general: { 'primary-color': '#274b5f', 'text-color': '#eeeeee', 'content-bg-color': '#fefefe' },
      },
    }

    it('should warn again for a different failing theme', fakeAsync(() => {
      TestBed.inject(ThemeConfigService)
      const spy = warnSpy()

      const themeService = TestBed.inject(ThemeService)
      themeService.currentTheme$.publish(lowContrastTheme)
      tick(500)
      themeService.currentTheme$.publish(otherLowContrastTheme)
      tick(500)

      expect(spy).toHaveBeenCalledTimes(2)
      spy.mockRestore()
    }))

    it('should warn again for a theme that was clean in between (A, B, A)', fakeAsync(() => {
      TestBed.inject(ThemeConfigService)
      const spy = warnSpy()

      const themeService = TestBed.inject(ThemeService)
      themeService.currentTheme$.publish(lowContrastTheme)
      tick(500)
      themeService.currentTheme$.publish({ ...theme, id: 'clean-theme' })
      tick(500)
      themeService.currentTheme$.publish(lowContrastTheme)
      tick(500)

      expect(spy).toHaveBeenCalledTimes(2)
      spy.mockRestore()
    }))

    it('should not warn twice when the same theme is emitted twice', fakeAsync(() => {
      TestBed.inject(ThemeConfigService)
      const spy = warnSpy()

      const themeService = TestBed.inject(ThemeService)
      themeService.currentTheme$.publish(lowContrastTheme)
      tick(500)
      themeService.currentTheme$.publish(lowContrastTheme)
      tick(500)

      expect(spy).toHaveBeenCalledTimes(1)
      spy.mockRestore()
    }))
  })

  it('next override value should override previous', fakeAsync(() => {
    const overrides: Array<ThemeOverride> = [
      {
        type: OverrideType.OPTIMUS,
        value:
          '{"semantic": { "primary": {"500": "#ff1e00" },"extend": {"onecx": {"topbar": {"bg": {"color": "#ff1e00" }},"menu": {"text": {"color": "#ff1e00" }}}}}}', //first override round sets colors red
      },
      {
        type: OverrideType.OPTIMUS,
        value:
          '{"semantic": { "primary": {"500": "#ffea00" },"extend": {"onecx": {"topbar": {"bg": {"color": "#ffea00" }}}}}}', //second round sets colors yellow, should override 1st and 2nd variable
      },
      {
        type: OverrideType.OPTIMUS,
        value: '{"semantic":{ "primary": {"500": "#04ff00" }}}', //sets colors green, should overwrite 1st variable
      },
    ]

    TestBed.inject(ThemeConfigService)
    const themeService = TestBed.inject(ThemeService)
    const optimus = TestBed.inject(Optimus)
    const spy = jest.spyOn(optimus, 'setThemeConfig')

    themeService.currentTheme$.publish({
      ...theme,
      overrides: overrides,
    })

    tick(100)

    expect(spy).toHaveBeenCalled()
    const callArg = spy.mock.calls.at(-1)?.[0] as any
    expect(callArg).toBeTruthy()

    const preset = callArg.theme.preset

    expect(preset.semantic.extend.onecx.menu.text.color).toEqual('#ff1e00')

    expect(preset.semantic.extend.onecx.topbar.bg.color).toEqual('#ffea00')

    expect(preset.semantic.primary['500']).toEqual('#04ff00')
  }))
})
