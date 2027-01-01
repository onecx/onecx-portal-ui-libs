import { TestBed } from '@angular/core/testing'
import { ThemeService } from '@onecx/angular-integration-interface'
import { provideAppStateServiceMock } from '@onecx/angular-integration-interface/mocks'
import { UseStyle } from '@openng/optimus-ui/usestyle'
import { NEVER } from 'rxjs'
import { CustomUseStyle } from '../services/custom-use-style.service'
import { IS_ADVANCED_THEMING } from '../services/theme-config.service'
import { provideThemeConfig, THEME_OVERRIDES, ThemeConfigProviderOptions } from './application-config'

function configure(options?: ThemeConfigProviderOptions) {
  TestBed.configureTestingModule({
    providers: [
      provideAppStateServiceMock(),
      { provide: ThemeService, useValue: { currentTheme$: NEVER } },
      provideThemeConfig(options),
    ],
  })
}

describe('provideThemeConfig', () => {
  it('given no options, when overrides are injected, then none are registered', () => {
    configure()

    expect(TestBed.inject(THEME_OVERRIDES, null, { optional: true })).toBeNull()
  })

  it('given an overrides object, when overrides are injected, then that object is returned', () => {
    const overrides = { semantic: {} }
    configure({ overrides })

    expect(TestBed.inject(THEME_OVERRIDES)).toBe(overrides)
  })

  it('given an overrides factory, when overrides are injected, then the function is provided unexecuted', () => {
    const overrides = vi.fn(() => ({ semantic: {} }))
    configure({ overrides })

    expect(TestBed.inject(THEME_OVERRIDES)).toBe(overrides)
    expect(overrides).not.toHaveBeenCalled()
  })

  it('given no theming option, when the flag is injected, then advanced theming is off', () => {
    configure()

    expect(TestBed.inject(IS_ADVANCED_THEMING)).toBe(false)
  })

  it('given advanced theming is requested, when the flag is injected, then it is on', () => {
    configure({ isAdvancedTheming: true })

    expect(TestBed.inject(IS_ADVANCED_THEMING)).toBe(true)
  })

  it('given the theme config, when the style handling is injected, then styles are scoped per app', () => {
    configure()

    expect(TestBed.inject(UseStyle)).toBeInstanceOf(CustomUseStyle)
  })
})
