import { inject, Injectable, Injector, runInInjectionContext, Type } from '@angular/core'
import {
  ActivatedRouteSnapshot,
  CanActivate,
  CanActivateFn,
  GuardResult,
  MaybeAsync,
  Router,
  RouterStateSnapshot,
} from '@angular/router'
import { GuardsGatherer } from '../services/guards-gatherer.service'
import { GuardsNavigationStateController } from '../services/guards-navigation-controller.service'
import { GUARD_MODE, GuardsNavigationState } from '../model/guard-navigation.model'
import {
  combineToActivateGuardResult,
  executeRouterSyncGuard,
  getUrlFromSnapshot,
  isRedirect,
  logGuardsDebug,
  resolveToPromise,
} from './guards-utils.utils'
import { callerInjector, guardCheckOrAllow } from './guard-run.utils'
import { createLogger } from './logger.utils'

/** What one run of the guards needs besides the guards and their arguments. */
interface GuardRunScope {
  readonly logger: ReturnType<typeof createLogger>
  readonly injector: Injector
}

/**
 * Wrapper for canActivate guards that handles the navigation state and executes guards accordingly.
 *
 * It performs the activation checks in different scenarios based on the navigation state.
 */
@Injectable({ providedIn: 'root' })
export class ActivateGuardsWrapper {
  private readonly injector = inject(Injector)
  private readonly guardsGatherer = inject(GuardsGatherer)
  protected router = inject(Router)
  private readonly guardsNavigationStateController = inject(GuardsNavigationStateController)

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot,
    guards: Array<CanActivateFn | Type<CanActivate>>
  ): MaybeAsync<GuardResult> {
    const logger = createLogger('ActivateGuardsWrapper')
    const scope: GuardRunScope = { logger, injector: callerInjector(this.injector) }
    const guardsNavigationState = this.router.getCurrentNavigation()?.extras.state ?? ({} as GuardsNavigationState)
    const futureUrl = getUrlFromSnapshot(route)

    switch (this.guardsNavigationStateController.getMode(guardsNavigationState)) {
      // We need to let guards run if this is initial router sync
      // If navigation cannot be performed, a new event for window.history will be emitted with navigationId === -1
      // This will be handled by the Shell
      // Additionally, during GuardsCheckEnd, the results will be reported so Shell can decide what to do
      // Redirects (UrlTree or RedirectCommand) are kept so the application can navigate to the redirect target
      case GUARD_MODE.INITIAL_ROUTER_SYNC:
        return this.executeActivateGuards(scope, route, state, guards, combineToActivateGuardResult)
      // Navigation was already agreed on during the guard check, so only redirects are respected
      case GUARD_MODE.ROUTER_SYNC:
        return this.executeActivateGuards(scope, route, state, guards, combineToActivateGuardResult).then((result) =>
          isRedirect(result) ? result : executeRouterSyncGuard()
        )
      // A redirect counts as allowed here: the redirect is performed later during ROUTER_SYNC
      // Returning it would skip GuardsCheckEnd, so the requesting app would wait until the check times out
      case GUARD_MODE.GUARD_CHECK:
        return this.executeActivateGuards(scope, route, state, guards, combineToActivateGuardResult).then((result) => {
          if (result === false) {
            logGuardsDebug('GuardCheck - Route is guarded for activation, resolving false.')
            this.guardsGatherer.resolveRoute(futureUrl, false)
          }

          return result !== false
        })
      case GUARD_MODE.NAVIGATION_REQUESTED: {
        //Wait until we received info from others
        const checkStartPromise = guardCheckOrAllow(
          this.guardsNavigationStateController.getGuardCheckPromise(guardsNavigationState),
          logger
        )
        return checkStartPromise.then((result) => {
          if (result === false) {
            logger.warn(
              `Cannot route to ${futureUrl} because ${state.url} deactivation is guarded or ${futureUrl} activation its guarded.`
            )
            return false
          }
          return this.executeActivateGuards(scope, route, state, guards, combineToActivateGuardResult)
        })
      }
    }
  }

  private executeActivateGuards<T extends boolean | GuardResult>(
    scope: GuardRunScope,
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot,
    guards: Array<CanActivateFn | Type<CanActivate>>,
    combineFn: (results: GuardResult[]) => T
  ): Promise<T> {
    if (!route.routeConfig) {
      scope.logger.warn('No route configuration found for canActivate guard.')
      logGuardsDebug('No route configuration found for canActivate guard.')
      return Promise.resolve(true as T)
    }

    const guardRuns = guards.map((guard) => this.mapActivateGuardToFunctionReturningPromise(guard, scope.injector))

    const canActivateResults = Promise.all(
      guardRuns.map((fn) => {
        try {
          return fn(route, state)
        } catch {
          scope.logger.warn('Guard does not implement canActivate:', fn)
          return Promise.resolve(true) // Default to true if guard does not implement canActivate
        }
      })
    )
    return canActivateResults.then((results) => combineFn(results))
  }
  private mapActivateGuardToFunctionReturningPromise(
    guard: Type<CanActivate> | CanActivateFn,
    injector: Injector
  ): (route: ActivatedRouteSnapshot, state: RouterStateSnapshot) => Promise<GuardResult> {
    if (this.isCanActivateClassBasedGuard(guard)) {
      // guard for CanActivate is not a guard instance but class definition
      const guardInstance = this.injector.get(guard)
      return (route, state) =>
        resolveToPromise(runInInjectionContext(injector, () => guardInstance.canActivate(route, state)))
    }

    return (route, state) => resolveToPromise(runInInjectionContext(injector, () => guard(route, state)))
  }

  private isCanActivateClassBasedGuard(guard: Type<CanActivate> | CanActivateFn): guard is Type<CanActivate> {
    return typeof guard === 'function' && guard.prototype && 'canActivate' in guard.prototype
  }
}
