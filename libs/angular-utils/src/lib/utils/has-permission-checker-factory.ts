import { Injector } from '@angular/core'
import { UserService } from '@onecx/angular-integration-interface'
import { HAS_PERMISSION_CHECKER, HasPermissionChecker } from './has-permission-checker'

export function hasPermissionCheckerFactory(
  parentInjector: Injector,
  hasPermissionChecker: HasPermissionChecker | null
) {
  if (!hasPermissionChecker) {
    const injector = Injector.create({
      providers: [{ provide: HAS_PERMISSION_CHECKER, useExisting: UserService }],
      parent: parentInjector,
    })
    hasPermissionChecker = injector.get(HAS_PERMISSION_CHECKER)
  }
  return hasPermissionChecker
}
