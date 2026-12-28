import { createContext } from 'react'
import { matchPath, type Location, type Params } from 'react-router'
import type { SyncedGuardResult } from '@onecx/react-webcomponents'
import { GUARD_MODE, type GuardMode } from '../model/guard-navigation.model'
import type { MaybePromise } from '../utils/guard-types.utils'
import { combineToBoolean, resolveToPromise } from '../utils/guards-utils.utils'
import { createLogger } from '../utils/logger.utils'
import {
  RouteActivationResolver,
  type ActivationRouteContext,
  type CanActivateRouteRegistration,
} from './route-activation.model'
import { combineActivations, combineNavigation, guardFailure, type GuardEvaluation } from './guard-results'
import { resolveActivationParams } from './activation-path-matching'

const logger = createLogger('GuardsRegistry')

/** Context supplied to a guard registered with `useCanDeactivate`. */
export interface SyncedDeactivateContext {
  /** The location the router shows (the one being left). */
  location: Location
  /** The location the navigation leads to. */
  nextLocation: Location
  /** Why the guard runs. Only `NAVIGATION_REQUESTED` and `GUARD_CHECK` results can stop a navigation. */
  mode: GuardMode
}

/** Context supplied to a guard registered with `useCanActivate`. */
export interface SyncedActivateContext {
  /** The location being activated. */
  location: Location
  /** Target route parameters, or params of the first registered path that matched `location.pathname`. */
  params: Params
  /** Matched target branch and policy-owning route, present for route-tree policies. */
  route?: ActivationRouteContext
  /** Why the guard runs. Redirects also take effect during `ROUTER_SYNC`. */
  mode: GuardMode
}

/** Return `false` to stay, or `{ redirectTo }` to redirect an own navigation within the app. */
export type SyncedCanDeactivateGuard = (context: SyncedDeactivateContext) => MaybePromise<SyncedGuardResult>

/** Return `false` to deny, or `{ redirectTo }` to redirect a navigation within the app. */
export type SyncedCanActivateGuard = (context: SyncedActivateContext) => MaybePromise<SyncedGuardResult>

interface CanActivateEntry {
  // Read on every run so a changed path prop takes effect without re-registering.
  getPaths: () => string[]
  guard: SyncedCanActivateGuard
}

interface RouteDeactivateEntry {
  getPath: () => string
  guard: SyncedCanDeactivateGuard
}

interface RouteActivationEntry {
  registration: CanActivateRouteRegistration
  getAppBasePath: () => string | undefined
}

/**
 * Holds the guards registered by `useCanDeactivate` / `useCanActivate` below a `GuardsConnector` and runs them.
 * Activation guards are kept in insertion order; when several redirect, the first redirect takes precedence.
 */
export class GuardsRegistry {
  private readonly canDeactivateGuards = new Set<SyncedCanDeactivateGuard>()
  private readonly routeDeactivateEntries = new Set<RouteDeactivateEntry>()
  private readonly activationEntries = new Set<CanActivateEntry | RouteActivationEntry>()
  private readonly routeResolver = new RouteActivationResolver()

  /**
   * Registers a canDeactivate guard.
   * @param guard - guard to run for every navigation away from the current location.
   * @returns function that unregisters the guard.
   */
  addCanDeactivate(guard: SyncedCanDeactivateGuard): () => void {
    this.canDeactivateGuards.add(guard)
    return () => this.canDeactivateGuards.delete(guard)
  }

  /**
   * Registers a guard that runs when the matched route is left.
   * @param getPath - returns the absolute route pattern to protect.
   * @param guard - guard to run when leaving the matched route.
   * @returns function that unregisters the guard.
   */
  addRouteCanDeactivate(getPath: () => string, guard: SyncedCanDeactivateGuard): () => void {
    const entry: RouteDeactivateEntry = { getPath, guard }
    this.routeDeactivateEntries.add(entry)
    return () => this.routeDeactivateEntries.delete(entry)
  }

  /**
   * Registers a canActivate guard for route patterns.
   * @param getPaths - returns the absolute path patterns the guard protects (matched with `end: true`).
   * @param guard - guard to run when a target location matches one of the patterns.
   * @returns function that unregisters the guard.
   */
  addCanActivate(getPaths: () => string[], guard: SyncedCanActivateGuard): () => void {
    const entry: CanActivateEntry = { getPaths, guard }
    this.activationEntries.add(entry)
    return () => this.activationEntries.delete(entry)
  }

  /**
   * Registers a route tree whose policies are matched against each target.
   * @param registration - route tree and optional basename.
   * @param getAppBasePath - reads the current application base path.
   */
  addRouteActivation(registration: CanActivateRouteRegistration, getAppBasePath: () => string | undefined): void {
    this.activationEntries.add({ registration, getAppBasePath })
  }

  /**
   * Runs every canDeactivate guard (from → to) and the canActivate guards matching `to`.
   * Never rejects: a guard that throws or rejects counts as `false`.
   * @param mode - guard mode passed to the guards.
   * @param from - location being left.
   * @param to - target location.
   * @returns `false` if any guard denied the navigation, otherwise `true`.
   */
  async canNavigate(mode: GuardMode, from: Location, to: Location): Promise<boolean> {
    const [deactivations, activations] = await this.navigationResults(mode, from, to)
    return combineToBoolean(
      [...deactivations, ...activations].map((result) => result !== false && result !== guardFailure)
    )
  }

  /** Runs own-navigation guards, retaining redirects and deactivation denial precedence. */
  async canNavigateWithRedirect(mode: GuardMode, from: Location, to: Location): Promise<SyncedGuardResult> {
    const [deactivations, activations] = await this.navigationResults(mode, from, to)
    return combineNavigation(deactivations, activations)
  }

  /** Answers a non-committing cross-app check without changing the boolean protocol. */
  async canNavigateForCheck(from: Location, to: Location): Promise<boolean> {
    const [deactivations, activations] = await this.navigationResults(GUARD_MODE.GUARD_CHECK, from, to)
    return (
      !deactivations.includes(false) &&
      !deactivations.includes(guardFailure) &&
      combineActivations(activations) !== false
    )
  }

  /** Runs shell-sync guards, retaining only activation redirects; denials cannot veto a sync. */
  async shellSyncRedirect(from: Location, to: Location): Promise<SyncedGuardResult> {
    const mode = GUARD_MODE.ROUTER_SYNC
    void Promise.all(this.runDeactivations(mode, from, to)).catch((error: unknown) =>
      logger.warn('Router sync deactivation failed:', error)
    )
    const activations = await this.runCanActivate(mode, to)
    if (activations.includes(guardFailure)) throw new Error('Shell activation check failed')
    return combineActivations(activations)
  }

  private async navigationResults(mode: GuardMode, from: Location, to: Location): Promise<GuardEvaluation[][]> {
    return Promise.all([Promise.all(this.runDeactivations(mode, from, to)), this.runCanActivate(mode, to)])
  }

  private runDeactivations(mode: GuardMode, from: Location, to: Location): Promise<GuardEvaluation>[] {
    const deactivations = [...this.canDeactivateGuards].map((guard) =>
      runGuard(() => guard({ location: from, nextLocation: to, mode }))
    )
    const routeDeactivations = [...this.routeDeactivateEntries].map(({ getPath, guard }) =>
      runGuard(() =>
        isLeavingRoute(getPath(), from.pathname, to.pathname) ? guard({ location: from, nextLocation: to, mode }) : true
      )
    )
    return [...deactivations, ...routeDeactivations]
  }

  /**
   * Runs the canActivate guards matching `location`.
   * Never rejects: a guard that throws or rejects counts as `false`.
   * @param mode - guard mode passed to the guards.
   * @param location - location being activated.
   * @returns `false` if any guard denied the location, otherwise `true`.
   */
  async canActivate(mode: GuardMode, location: Location): Promise<boolean> {
    return combineToBoolean(
      (await this.runCanActivate(mode, location)).map((result) => result !== false && result !== guardFailure)
    )
  }

  /** Runs initial activation guards, retaining redirects. */
  async canActivateWithRedirect(mode: GuardMode, location: Location): Promise<SyncedGuardResult> {
    return combineActivations(await this.runCanActivate(mode, location))
  }

  private async runCanActivate(mode: GuardMode, location: Location): Promise<GuardEvaluation[]> {
    const results = await Promise.all(
      [...this.activationEntries].map(async (entry): Promise<GuardEvaluation[]> =>
        'guard' in entry
          ? [await this.runPathActivation(entry, mode, location)]
          : this.runRouteActivation(entry, mode, location)
      )
    )
    return results.flat()
  }

  private runPathActivation(
    { getPaths, guard }: CanActivateEntry,
    mode: GuardMode,
    location: Location
  ): Promise<GuardEvaluation> {
    const params = resolveActivationParams(getPaths, location.pathname)
    if (params === guardFailure) return Promise.resolve(guardFailure)
    return params ? runGuard(() => guard({ location, params, mode })) : Promise.resolve(true)
  }

  private async runRouteActivation(
    { registration, getAppBasePath }: RouteActivationEntry,
    mode: GuardMode,
    location: Location
  ): Promise<GuardEvaluation[]> {
    try {
      const invocations = await this.routeResolver.resolve(registration, getAppBasePath(), { location, mode })
      return await Promise.all(invocations.map(({ guard, context }) => runGuard(() => guard(context))))
    } catch (error) {
      logger.warn('Could not resolve canActivate routes, denying:', error)
      return [guardFailure]
    }
  }
}

function isLeavingRoute(path: string, from: string, to: string): boolean {
  const pattern = { path, end: false }
  const currentMatch = matchPath(pattern, from)
  if (!currentMatch) {
    return false
  }
  return currentMatch.pathnameBase !== matchPath(pattern, to)?.pathnameBase
}

async function runGuard(execute: () => MaybePromise<SyncedGuardResult>): Promise<GuardEvaluation> {
  try {
    const result = await resolveToPromise(execute())
    if (typeof result === 'boolean') return result
    if (result && typeof result.redirectTo === 'string') return result
    return guardFailure
  } catch (error) {
    logger.warn('Guard check failed, denying navigation:', error)
    return false
  }
}

/** Registry of the enclosing `GuardsConnector`. */
export const GuardsRegistryContext = createContext<GuardsRegistry | undefined>(undefined)
