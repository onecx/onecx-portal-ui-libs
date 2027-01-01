import { registerLocaleData } from '@angular/common'
import { UserService } from '@onecx/angular-integration-interface'
import { localeLoaders } from '@onecx/angular-utils'
import { firstValueFrom, skip } from 'rxjs'
import { createLogger } from './logger.utils'

const logger = createLogger('AngularAcceleratorModule')

/** Creates the app initializer which registers the Angular locale data of the user's language. */
export function appInitializer(userService: UserService) {
  return async () => {
    const lang = await firstValueFrom(userService.lang$.pipe(skip(1)))
    try {
      await localeLoaders[lang]?.().then((data) => registerLocaleData(data.default ?? data))
    } catch (error) {
      logger.warn(`Could not load locale data for '${lang}'. Angular pipes may not format correctly.`, error)
    }
  }
}
