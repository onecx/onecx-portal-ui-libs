import { TestBed } from '@angular/core/testing'
import { ThemeService } from '@onecx/angular-integration-interface'
import { SKIP_STYLE_SCOPING } from '@onecx/angular-utils'
import { Theme } from '@onecx/integration-interface'
import { Optimus } from '@openng/optimus-ui/config'
import { IS_ADVANCED_THEMING, ThemeConfigService } from './theme-config.service'
// loaded up front so the service's lazy imports resolve without a cold transform that outlasts `waitFor`
import '../preset/custom-preset'

export const theme: Theme = {
  id: 'my-test-theme',
  properties: {
    general: { 'primary-color': '#274b5f' },
    font: {},
    topbar: {},
    sidebar: {},
  },
}

export const settle = () => new Promise<void>((resolve) => setTimeout(resolve))

export function setupThemeConfig({ isAdvancedTheming }: { isAdvancedTheming: boolean }) {
  TestBed.configureTestingModule({
    providers: [
      ThemeConfigService,
      { provide: IS_ADVANCED_THEMING, useValue: isAdvancedTheming },
      { provide: SKIP_STYLE_SCOPING, useValue: true },
    ],
  })
  TestBed.inject(ThemeConfigService)
  const applied = vi.spyOn(TestBed.inject(Optimus), 'setThemeConfig')
  /** Publishes a theme and resolves with the configuration handed to Optimus for it */
  const publish = async (published: Theme) => {
    const count = applied.mock.calls.length
    await TestBed.inject(ThemeService).currentTheme$.publish(published)
    await vi.waitFor(() => expect(applied.mock.calls.length).toBeGreaterThan(count))
    // the contrast guard is imported lazily after the theme is applied
    await vi.dynamicImportSettled()
    await settle()
    return applied.mock.calls.at(-1)?.[0]
  }
  return { publish, applied }
}
