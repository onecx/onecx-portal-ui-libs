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
  it('should still apply the theme when the guard fails', fakeAsync(() => {
    warnOnLowThemeContrastMock.mockImplementationOnce(() => {
      throw new Error('guard broken')
    })
    TestBed.inject(ThemeConfigService)
    const setThemeConfigSpy = vi.spyOn(TestBed.inject(Optimus), 'setThemeConfig')

    TestBed.inject(ThemeService).currentTheme$.publish(lowContrastTheme)
    tick(500)

    expect(setThemeConfigSpy).toHaveBeenCalled()
  }))
})
