import { useInsertionEffect, useRef, useState, type RefObject } from 'react'
import { createPath, type Location } from 'react-router'
import type { SyncedNavigationApi } from '@onecx/react-webcomponents'
import type { GuardsRegistry } from './guards-registry'
import { useGateCheck } from './initial-route-gate-check'
import { useLocationRevision } from './initial-route-gate-revision'
import { routeId, type GateState } from './initial-route-gate.model'

type ApprovedRoute = { route: string; revision: number } | undefined

function isApprovedRoute(approved: ApprovedRoute, route: string, state: RefObject<GateState>): boolean {
  return approved?.route === route && approved.revision === state.current.revision && state.current.route === route
}

function useFinishApprovedRoute(approved: ApprovedRoute, route: string, state: RefObject<GateState>): void {
  useInsertionEffect(() => {
    if (approved && approved.route === route && approved.revision === state.current.revision) {
      state.current.finished = true
    }
  }, [approved, route])
}

function createInitialGateState(navigation: SyncedNavigationApi, location: Location): GateState {
  return {
    route: routeId(location),
    path: createPath(location),
    revision: 0,
    finished: false,
    traversalPending: navigation.isBrowserTraversalPending?.() ?? false,
    redirects: new Set(),
  }
}

/** Gates only the app's first admitted route; later shell follows retain their existing semantics. */
export function useInitialRouteGate(
  navigation: SyncedNavigationApi,
  registry: GuardsRegistry,
  location: Location
): boolean {
  const route = routeId(location)
  const state = useRef<GateState>(createInitialGateState(navigation, location))
  const revision = useLocationRevision(navigation, state)
  const [approved, setApproved] = useState<ApprovedRoute>()
  useFinishApprovedRoute(approved, route, state)
  useGateCheck({
    entrypoint: navigation.entrypoint,
    registry,
    location,
    revision,
    state,
    approve: setApproved,
    appBasePath: navigation.appBasePath,
    redirect: navigation.replaceWithResult,
  })
  return navigation.entrypoint !== 'app' || state.current.finished || isApprovedRoute(approved, route, state)
}
