import { useContext, useLayoutEffect, useRef } from 'react'
import { GuardsRegistryContext, type GuardsRegistry } from './guards-registry'
import type { SyncedCanActivateGuard, SyncedCanDeactivateGuard } from './guards-registry'

function useGuardsRegistry(hookName: string): GuardsRegistry {
  const registry = useContext(GuardsRegistryContext)
  if (!registry) {
    throw new Error(`${hookName} must be used within a GuardsConnector`)
  }
  return registry
}

/**
 * Registers a canDeactivate guard while the calling component is mounted.
 *
 * The guard runs before the location changes away from the one the router shows: for own navigations
 * (can cancel them), for guard checks requested by other apps (can veto them) and when the Shell moves the URL
 * (result ignored, a sync cannot be vetoed). Back/forward traversals are not guarded.
 *
 * Works under `SyncedRouterProvider` (no data router needed). Must be used below a `GuardsConnector`,
 * which `withApp` / `withRemote` provide.
 * @param guard - guard to run; the latest function is used, so it may close over current state.
 * @throws Error when used outside a `GuardsConnector`.
 */
export function useCanDeactivate(guard: SyncedCanDeactivateGuard): void {
  const registry = useGuardsRegistry('useCanDeactivate')
  const guardRef = useRef(guard)

  // Updated in a layout effect (not during render) so an aborted render cannot leak its guard.
  useLayoutEffect(() => {
    guardRef.current = guard
  })

  // Registered in a layout effect so it is in place before the connector's own effects run.
  // Registered once: the ref indirection keeps re-renders from re-registering.
  useLayoutEffect(() => registry.addCanDeactivate((context) => guardRef.current(context)), [registry])
}

/**
 * Registers a canActivate guard for one or more route patterns while the calling component is mounted.
 *
 * Patterns are matched against the absolute target pathname with React Router's `matchPath` (`end: true`),
 * so `/x/*` and `:id` params work. Build them from `useSyncedNavigation().appBasePath`, e.g.
 * `` `${appBasePath}/orders/:id` ``. The params of the first matching pattern are passed to the guard.
 *
 * Works under `SyncedRouterProvider` (no data router needed). Must be used below a `GuardsConnector`.
 * @param path - absolute path pattern(s) the guard protects; may change between renders.
 * @param guard - guard to run; the latest function is used, so it may close over current state.
 * @throws Error when used outside a `GuardsConnector`.
 */
export function useCanActivate(path: string | string[], guard: SyncedCanActivateGuard): void {
  const registry = useGuardsRegistry('useCanActivate')
  const guardRef = useRef(guard)
  const pathRef = useRef(path)

  useLayoutEffect(() => {
    guardRef.current = guard
    pathRef.current = path
  })

  useLayoutEffect(
    () =>
      registry.addCanActivate(
        () => (Array.isArray(pathRef.current) ? pathRef.current : [pathRef.current]),
        (context) => guardRef.current(context)
      ),
    [registry]
  )
}
