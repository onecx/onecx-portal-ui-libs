import { TestBed, fakeAsync, tick } from '@angular/core/testing'
import { FakeTopic } from '@onecx/accelerator'
import { IS_ADVANCED_THEMING, ThemeConfigService } from './theme-config.service'
import { ThemeService } from '@onecx/angular-integration-interface'
import { Optimus } from '@openng/optimus-ui/config'
import { SKIP_STYLE_SCOPING } from '@onecx/angular-utils'
import { Theme } from '@onecx/integration-interface'
import { warnOnLowThemeContrast } from '../utils/theme-contrast'

// pass-through mock: keeps the real guard behaviour, lets a single test make the guard throw
vi.mock('../utils/theme-contrast', async () => {
  const actual = await vi.importActual<typeof import('../utils/theme-contrast')>('../utils/theme-contrast')
  return { ...actual, warnOnLowThemeContrast: vi.fn(actual.warnOnLowThemeContrast) }
})
const warnOnLowThemeContrastMock = vi.mocked(warnOnLowThemeContrast)

// #cccccc on the default content background is ~1.6:1, far below the 4.5:1 text threshold
const lowContrastTheme: Theme = {
  id: 'low-contrast-theme',
  properties: {
    general: { 'primary-color': '#274b5f', 'text-color': '#cccccc', 'content-bg-color': '#ffffff' },
  },
}

// a second failing theme with a different id and different colour values
const otherLowContrastTheme: Theme = {
  id: 'other-low-contrast-theme',
  properties: {
    general: { 'primary-color': '#274b5f', 'text-color': '#eeeeee', 'content-bg-color': '#fefefe' },
  },
}

// the guard warns through console.warn (the debug logger would need an enabled namespace);
// isDevMode() is true under vitest
const warnSpy = () => vi.spyOn(console, 'warn').mockImplementation(() => undefined)

beforeEach(() => {
  TestBed.configureTestingModule({
    providers: [
      ThemeConfigService,
      { provide: IS_ADVANCED_THEMING, useValue: true },
      { provide: ThemeService, useValue: { currentTheme$: new FakeTopic() } },
      { provide: SKIP_STYLE_SCOPING, useValue: true },
    ],
  })
})

describe('ThemeConfigService contrast guard failure', () => {
  it('should log a failing guard and still apply the theme', fakeAsync(() => {
    warnOnLowThemeContrastMock.mockImplementationOnce(() => {
      throw new Error('guard broken')
    })
    TestBed.inject(ThemeConfigService)
    const spy = warnSpy()
    const setThemeConfigSpy = vi.spyOn(TestBed.inject(Optimus), 'setThemeConfig')

    TestBed.inject(ThemeService).currentTheme$.publish(lowContrastTheme)
    tick(500)

    expect(spy).toHaveBeenCalledTimes(1)
    expect(spy.mock.calls[0][0]).toContain('guard failed')
    expect(spy.mock.calls[0][1]).toBeInstanceOf(Error)
    expect(setThemeConfigSpy).toHaveBeenCalled()
    spy.mockRestore()
  }))

  it('should retry the guard for a later emission after it failed', fakeAsync(() => {
    warnOnLowThemeContrastMock.mockImplementationOnce(() => {
      throw new Error('guard broken')
    })
    TestBed.inject(ThemeConfigService)
    const spy = warnSpy()

    const themeService = TestBed.inject(ThemeService)
    themeService.currentTheme$.publish(lowContrastTheme)
    tick(500)
    themeService.currentTheme$.publish(otherLowContrastTheme)
    tick(500)

    expect(spy).toHaveBeenCalledTimes(2)
    expect(spy.mock.calls[1][0]).toContain('content text')
    spy.mockRestore()
  }))
})
