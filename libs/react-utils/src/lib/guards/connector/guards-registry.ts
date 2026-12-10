import { createContext } from 'react'
import { matchPath, type Location, type Params } from 'react-router'
import type { GuardMode } from '../model/guard-navigation.model'
import type { GuardResult, MaybePromise } from '../utils/guard-types.utils'
import { combineToBoolean, resolveToPromise } from '../utils/guards-utils.utils'
import { createLogger } from '../utils/logger.utils'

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
  /** Params of the first registered path that matched `location.pathname`. */
  params: Params
  /** Why the guard runs. Only `NAVIGATION_REQUESTED`, `GUARD_CHECK` and `INITIAL_ROUTER_SYNC` results have an effect. */
  mode: GuardMode
}

/** Guard registered with `useCanDeactivate`. Return (or resolve) `false` to keep the current location. */
export type SyncedCanDeactivateGuard = (context: SyncedDeactivateContext) => MaybePromise<GuardResult>

/** Guard registered with `useCanActivate`. Return (or resolve) `false` to deny the target location. */
export type SyncedCanActivateGuard = (context: SyncedActivateContext) => MaybePromise<GuardResult>

interface CanActivateEntry {
  // Read on every run so a changed path prop takes effect without re-registering.
  getPaths: () => string[]
  guard: SyncedCanActivateGuard
}

/**
 * Holds the guards registered by `useCanDeactivate` / `useCanActivate` below a `GuardsConnector` and runs them.
 * Guards are kept in insertion order; the combined result does not depend on it.
 */
export class GuardsRegistry {
  private readonly canDeactivateGuards = new Set<SyncedCanDeactivateGuard>()
  private readonly canActivateEntries = new Set<CanActivateEntry>()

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
   * Registers a canActivate guard for route patterns.
   * @param getPaths - returns the absolute path patterns the guard protects (matched with `end: true`).
   * @param guard - guard to run when a target location matches one of the patterns.
   * @returns function that unregisters the guard.
   */
  addCanActivate(getPaths: () => string[], guard: SyncedCanActivateGuard): () => void {
    const entry: CanActivateEntry = { getPaths, guard }
    this.canActivateEntries.add(entry)
    return () => this.canActivateEntries.delete(entry)
  }

  /**
   * Runs every canDeactivate guard (from → to) and the canActivate guards matching `to`.
   * Never rejects: a guard that throws or rejects counts as `true`.
   * @param mode - guard mode passed to the guards.
   * @param from - location being left.
   * @param to - target location.
   * @returns `false` if any guard denied the navigation, otherwise `true`.
   */
  async canNavigate(mode: GuardMode, from: Location, to: Location): Promise<boolean> {
    const deactivations = [...this.canDeactivateGuards].map((guard) =>
      runGuard(() => guard({ location: from, nextLocation: to, mode }))
    )
    const results = await Promise.all([...deactivations, ...this.runCanActivate(mode, to)])
    return combineToBoolean(results)
  }

  /**
   * Runs the canActivate guards matching `location`.
   * Never rejects: a guard that throws or rejects counts as `true`.
   * @param mode - guard mode passed to the guards.
   * @param location - location being activated.
   * @returns `false` if any guard denied the location, otherwise `true`.
   */
  async canActivate(mode: GuardMode, location: Location): Promise<boolean> {
    return combineToBoolean(await Promise.all(this.runCanActivate(mode, location)))
  }

  private runCanActivate(mode: GuardMode, location: Location): Promise<GuardResult>[] {
    const runs: Promise<GuardResult>[] = []
    for (const { getPaths, guard } of this.canActivateEntries) {
      const params = matchParams(getPaths(), location.pathname)
      if (params) {
        runs.push(runGuard(() => guard({ location, params, mode })))
      }
    }
    return runs
  }
}

function matchParams(paths: string[], pathname: string): Params | undefined {
  for (const path of paths) {
    const match = matchPath({ path, end: true }, pathname)
    if (match) {
      return match.params
    }
  }
  return undefined
}

// Same policy as the existing guard wrappers: a broken guard must not lock the user in or out.
function runGuard(execute: () => MaybePromise<GuardResult>): Promise<GuardResult> {
  try {
    return resolveToPromise(execute()).catch((error: unknown) => {
      logger.warn('Guard rejected, treating it as allowed:', error)
      return true
    })
  } catch (error) {
    logger.warn('Guard threw, treating it as allowed:', error)
    return Promise.resolve(true)
  }
}

/** Registry of the enclosing `GuardsConnector`. */
export const GuardsRegistryContext = createContext<GuardsRegistry | undefined>(undefined)
