import { ENVIRONMENT_INITIALIZER, Injectable, InjectionToken, inject, isDevMode } from '@angular/core'
import { ThemeService } from '@onecx/angular-integration-interface'
import { Theme as OneCXTheme, OverrideType, ThemeOverride } from '@onecx/integration-interface'
import { Base } from '@openng/optimus-ui/base'
import { Optimus } from '@openng/optimus-ui/config'
import ThemeConfig from '../utils/theme-config'
import { createLogger } from '../utils/logger.utils'
import { ThemeVariablesInput } from '../utils/theme-contrast'
import { CustomUseStyle } from './custom-use-style.service'
import { UseStyle } from '@openng/optimus-ui/usestyle'
import { Theme } from '@openng/optimus-ui-styled'
import { mergeDeep } from '@onecx/angular-utils'

export const IS_ADVANCED_THEMING = new InjectionToken<boolean>('IS_ADVANCED_THEMING')

export function provideThemeConfigService(isAdvanced?: boolean) {
  Theme.clearLoadedStyleNames()
  Base.clearLoadedStyleNames()
  return [
    {
      provide: ENVIRONMENT_INITIALIZER,
      multi: true,
      useFactory() {
        return () => inject(ThemeConfigService)
      },
    },
    ThemeConfigService,
    {
      provide: UseStyle,
      useClass: CustomUseStyle,
    },
    { provide: IS_ADVANCED_THEMING, useValue: isAdvanced ?? false },
  ]
}

@Injectable({
  providedIn: 'root',
})
export class ThemeConfigService {
  private themeService = inject(ThemeService)
  private optimus = inject(Optimus)
  private readonly isAdvancedTheming = inject(IS_ADVANCED_THEMING)
  private readonly logger = createLogger('ThemeConfigService')
  /** Last theme the contrast guard warned about; an unchanged theme emission must not repeat the warning */
  private lastWarnedThemeKey: string | undefined
  /** The dev-mode contrast guard modules, loaded lazily so they never ship in production bundles */
  private contrastGuard:
    | Promise<{
        warn: (variables: ThemeVariablesInput | undefined, defaults?: ThemeVariablesInput) => unknown[]
      }>
    | undefined

  constructor() {
    this.themeService.currentTheme$.subscribe((theme) => {
      this.applyThemeVariables(theme)
    })
  }

  private foldOverrides(overrides?: ThemeOverride[]) {
    if (!overrides?.length) return {}

    return overrides.reduce((result, override) => {
      if (!override.value) return result
      return mergeDeep(result, override.value)
    }, {})
  }

  private parseOptimusOverridesValue(overrides?: ThemeOverride[]) {
    if (!overrides?.length) return {}
    const parsedOverrides: any = []
    overrides
      .filter((el) => el.type === OverrideType.OPTIMUS)
      .forEach((element: ThemeOverride) => {
        if (element.value) {
          const override = { ...element, value: JSON.parse(element.value) }
          parsedOverrides.push(override)
        }
      })
    return parsedOverrides
  }

  async applyThemeVariables(oldTheme: OneCXTheme): Promise<void> {
    const oldThemeVariables = oldTheme.properties
    const overridesFolded = this.isAdvancedTheming
      ? this.foldOverrides(this.parseOptimusOverridesValue(oldTheme.overrides))
      : {}

    const themeConfig = new ThemeConfig(oldThemeVariables)
    const preset = await (await import('../preset/custom-preset')).CustomPreset
    this.optimus.setThemeConfig({
      theme: {
        preset: mergeDeep(preset, mergeDeep(themeConfig.getConfig(), overridesFolded)),
        options: { darkModeSelector: false },
      },
    })
    // the guard is advisory: it runs after the theme is applied and must never block or break it,
    // so a failure is logged and the cached guard cleared for the next emission to retry
    void this.warnOnLowContrast(oldTheme).catch((error) => this.handleGuardFailure(error))
  }

  private handleGuardFailure(error: unknown): void {
    this.contrastGuard = undefined
    this.logger.warn('Theme contrast guard failed, the theme is applied anyway:', error)
  }

  private async warnOnLowContrast(theme: OneCXTheme): Promise<void> {
    if (!isDevMode()) return
    this.contrastGuard ??= Promise.all([
      import('../utils/theme-contrast'),
      import('../preset/default-theme-variables'),
    ]).then(([{ warnOnLowThemeContrast }, { default: defaultThemeVariables }]) => ({
      warn: (variables: ThemeVariablesInput | undefined) =>
        warnOnLowThemeContrast(variables, this.logger, defaultThemeVariables as ThemeVariablesInput),
    }))
    const guard = await this.contrastGuard
    const themeKey = JSON.stringify(theme)
    if (themeKey === this.lastWarnedThemeKey) return
    const findings = guard.warn(theme.properties as ThemeVariablesInput)
    // remember only warned themes; reset the key when a theme is clean so a theme that
    // becomes failing again warns again
    this.lastWarnedThemeKey = findings.length > 0 ? themeKey : undefined
  }
}
