import { inject, Injectable, Injector, runInInjectionContext, Type } from '@angular/core'
import {
  ActivatedRouteSnapshot,
  CanDeactivate,
  CanDeactivateFn,
  GuardResult,
  MaybeAsync,
  Router,
  RouterStateSnapshot,
} from '@angular/router'
import { GuardsGatherer } from '../services/guards-gatherer.service'
import { GuardsNavigationStateController } from '../services/guards-navigation-controller.service'
import { GUARD_MODE, GuardsNavigationState } from '../model/guard-navigation.model'
import {
  combineToBoolean,
  combineToGuardResult,
  executeRouterSyncGuard,
  logGuardsDebug,
  resolveToPromise,
} from './guards-utils.utils'
import { allowUnimplemented, callerInjector, denyOnFailure, guardCheckOrAllow, isClass } from './guard-run.utils'
import { createLogger } from './logger.utils'

/** What one run of the guards needs besides the guards and their arguments. */
interface GuardRunScope {
  readonly logger: ReturnType<typeof createLogger>
  readonly injector: Injector
}

/**
 * Wrapper for canDeactivate guards that handles the navigation state and executes guards accordingly.
 *
 * It performs the deactivation checks in different scenarios based on the navigation state
 */
@Injectable({ providedIn: 'root' })
export class DeactivateGuardsWrapper {
  private readonly injector = inject(Injector)
  private readonly guardsGatherer = inject(GuardsGatherer)
  protected router = inject(Router)
  private readonly guardsNavigationStateController = inject(GuardsNavigationStateController)

  canDeactivate(
    component: any,
    currentRoute: ActivatedRouteSnapshot,
    currentState: RouterStateSnapshot,
    nextState: RouterStateSnapshot,
    guards: Array<CanDeactivateFn<any> | Type<CanDeactivate<any>>>
  ): MaybeAsync<GuardResult> {
    const logger = createLogger('DeactivateGuardsWrapper')
    const scope: GuardRunScope = { logger, injector: callerInjector(this.injector) }
    const guardsNavigationState = (this.router.getCurrentNavigation()?.extras.state ?? {}) as GuardsNavigationState
    const futureUrl = nextState.url

    switch (this.guardsNavigationStateController.getMode(guardsNavigationState)) {
      case GUARD_MODE.INITIAL_ROUTER_SYNC:
        return this.executeDeactivateGuards(
          scope,
          component,
          currentRoute,
          currentState,
          nextState,
          guards,
          combineToBoolean
        )
      case GUARD_MODE.ROUTER_SYNC:
        return this.executeDeactivateGuards(
          scope,
          component,
          currentRoute,
          currentState,
          nextState,
          guards,
          combineToBoolean
        ).then(() => executeRouterSyncGuard())
      case GUARD_MODE.GUARD_CHECK:
        return this.executeDeactivateGuards(
          scope,
          component,
          currentRoute,
          currentState,
          nextState,
          guards,
          combineToBoolean
        ).then((result) => {
          if (result === false) {
            logGuardsDebug('GuardCheck - Route is guarded for deactivation, resolving false.')
            this.guardsGatherer.resolveRoute(futureUrl, false)
          }

          return result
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
              `Cannot route to ${futureUrl} because ${currentState.url} deactivation is guarded or ${futureUrl} activation its guarded.`
            )
            return false
          }
          return this.executeDeactivateGuards(
            scope,
            component,
            currentRoute,
            currentState,
            nextState,
            guards,
            combineToGuardResult
          )
        })
      }
    }
  }

  private executeDeactivateGuards<T extends boolean | GuardResult>(
    scope: GuardRunScope,
    component: any,
    currentRoute: ActivatedRouteSnapshot,
    currentState: RouterStateSnapshot,
    nextState: RouterStateSnapshot,
    guards: Array<CanDeactivateFn<any> | Type<CanDeactivate<any>>>,
    combineFn: (results: GuardResult[]) => T
  ) {
    if (!currentRoute.routeConfig) {
      logGuardsDebug('No route configuration found for canActivate guard.')
      return Promise.resolve(true as T)
    }

    const canDeactivateResults = Promise.all(
      guards.map((guard) => this.runDeactivateGuard(guard, scope, [component, currentRoute, currentState, nextState]))
    )
    return canDeactivateResults.then((results) => combineFn(results))
  }

  private runDeactivateGuard(
    guard: Type<CanDeactivate<any>> | CanDeactivateFn<any>,
    scope: GuardRunScope,
    args: Parameters<CanDeactivateFn<any>>
  ): Promise<GuardResult> {
    const run = () => this.mapDeactivateGuardToFunctionReturningPromise(guard, scope.injector)(...args)
    return denyOnFailure(run, scope.logger, 'canDeactivate')
  }

  private mapDeactivateGuardToFunctionReturningPromise(
    guard: Type<CanDeactivate<any>> | CanDeactivateFn<any>,
    injector: Injector
  ): (
    component: any,
    currentRoute: ActivatedRouteSnapshot,
    currentState: RouterStateSnapshot,
    nextState: RouterStateSnapshot
  ) => Promise<GuardResult> {
    if (this.isCanDeactivateClassBasedGuard(guard)) {
      // guard for CanDeactivate is not a guard instance but class definition
      const guardInstance = this.injector.get(guard)
      return (component, currentRoute, currentState, nextState) =>
        resolveToPromise(
          runInInjectionContext(injector, () =>
            guardInstance.canDeactivate(component, currentRoute, currentState, nextState)
          )
        )
    }

    if (isClass(guard)) {
      return allowUnimplemented(guard, 'DeactivateGuardsWrapper', 'canDeactivate')
    }

    return (component, currentRoute, currentState, nextState) =>
      resolveToPromise(runInInjectionContext(injector, () => guard(component, currentRoute, currentState, nextState)))
  }

  private isCanDeactivateClassBasedGuard(
    guard: Type<CanDeactivate<any>> | CanDeactivateFn<any>
  ): guard is Type<CanDeactivate<any>> {
    return typeof guard === 'function' && guard.prototype && 'canDeactivate' in guard.prototype
  }
}
