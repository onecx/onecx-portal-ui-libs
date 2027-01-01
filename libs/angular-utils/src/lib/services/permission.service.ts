import { inject, Injectable } from '@angular/core'
import { UserService } from '@onecx/angular-integration-interface'
import { HAS_PERMISSION_CHECKER, HasPermissionChecker } from '../utils/has-permission-checker'
import { from, map, Observable, of } from 'rxjs'

/**
 * Service to check and list user permissions using an injected custom permission checker or the UserService.
 */
@Injectable()
export class PermissionService {
  private userService = inject(UserService, { optional: true })
  private hasPermissionChecker = inject(HAS_PERMISSION_CHECKER, { optional: true })

  /**
   * All observables are cached to avoid infinite re-rendering loops when using the permission service in templates.
   */
  private cachedPermissions = new Map<string, Observable<boolean>>()
  private readonly userPermissions: Observable<string[] | undefined> = this.userService
    ? this.userService.getPermissions()
    : of(undefined)

  private readonly availableHasPermissionChecker: HasPermissionChecker | UserService

  constructor() {
    const permissionChecker = this.hasPermissionChecker || this.userService
    if (!permissionChecker) {
      throw new Error('UserService or HasPermissionChecker have to be provided to check permissions!')
    }
    this.availableHasPermissionChecker = permissionChecker
  }

  /**
   * Checks if the current user has the specified permission(s).
   * @param permissionKey A permission key or an array of permission keys to check.
   * @returns An observable that emits true if the user has the permission(s), false otherwise.
   */
  hasPermission(permissionKey: string | string[]): Observable<boolean> {
    const cacheKey = JSON.stringify(permissionKey)
    let result = this.cachedPermissions.get(cacheKey)

    if (!result) {
      result = this.checkPermission(permissionKey)
      this.cachedPermissions.set(cacheKey, result)
    }

    return result
  }

  private checkPermission(permissionKey: string | string[]): Observable<boolean> {
    if (!this.hasPermissionChecker?.getPermissions) {
      return from(this.availableHasPermissionChecker.hasPermission(permissionKey))
    }

    return this.hasPermissionChecker.getPermissions().pipe(
      map((permissions) => {
        if (Array.isArray(permissionKey)) {
          return permissionKey.every((key) => permissions?.includes(key))
        }

        return permissions.includes(permissionKey)
      })
    )
  }

  /**
   * Lists the permissions of the current user.
   * @returns An observable that emits an array of permission keys or undefined if the UserService is not available.
   */
  getPermissions(): Observable<string[] | undefined> {
    return this.userPermissions
  }
}
