import { DOCUMENT } from '@angular/common'
import { DestroyRef, inject, provideEnvironmentInitializer } from '@angular/core'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { TranslateService } from '@ngx-translate/core'
import { UserService } from '@onecx/angular-integration-interface'

/**
 * Default ngx-translate fallback language, used unless the app already configured one.
 * It only affects ngx-translate's default missing-translation handler: OneCX's
 * `MultiLanguageMissingTranslationHandler` resolves missing keys from `profile.settings.locales`
 * (or the browser locales) and ignores the fallback language. Setting it also fires
 * `TranslateService.onFallbackLangChange`, which `TranslationConnectionService` observes.
 */
export const STANDALONE_FALLBACK_LANGUAGE = 'en'

/**
 * Keeps the `lang` attribute of the document element in sync with the user language.
 * Only used by the standalone mode: inside the OneCX Shell the shell owns `<html lang>`
 * and the libraries never write it.
 */
export function provideStandaloneHtmlLang() {
  return [
    provideEnvironmentInitializer(() => {
      const document = inject(DOCUMENT)
      const userService = inject(UserService)
      const translateService = inject(TranslateService)
      const destroyRef = inject(DestroyRef)

      if (!translateService.getFallbackLang()) {
        translateService.setFallbackLang(STANDALONE_FALLBACK_LANGUAGE)
      }

      userService.lang$.pipe(takeUntilDestroyed(destroyRef)).subscribe((lang) => {
        if (lang) {
          document.documentElement.setAttribute('lang', lang)
        }
      })
    }),
  ]
}
