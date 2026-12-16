import { useInsertionEffect, useState, type RefObject } from 'react'
import { createPath, type Location } from 'react-router'
import type { SyncedNavigationApi } from '@onecx/react-webcomponents'
import { gateLogger, publishRevertNavigation, routeId, type GateState } from './initial-route-gate.model'

type SetRevision = (revision: number) => void

export function useLocationRevision(navigation: SyncedNavigationApi, state: RefObject<GateState>): number {
  const [revision, setRevision] = useState(0)
  useInsertionEffect(
    () => subscribeLocationRevision(navigation, state, setRevision),
    [
      navigation.entrypoint,
      navigation.subscribeLocationChanges,
      navigation.subscribeShellLocationRequests,
      navigation.subscribeShellLocationFailures,
      state,
    ]
  )
  useTraversalRevision(navigation, state, setRevision)
  return revision
}

function createInvalidate(state: RefObject<GateState>, setRevision: SetRevision) {
  return (to: Location) => {
    if (state.current.finished) return
    if (state.current.failedShellTarget !== createPath(to)) state.current.failedShellTarget = undefined
    state.current.route = routeId(to)
    state.current.path = createPath(to)
    state.current.traversalPending = false
    state.current.revision += 1
    setRevision(state.current.revision)
  }
}

function subscribeLocationRevision(
  navigation: SyncedNavigationApi,
  state: RefObject<GateState>,
  setRevision: SetRevision
) {
  if (navigation.entrypoint !== 'app') return
  const invalidate = createInvalidate(state, setRevision)
  const unsubscribe = navigation.subscribeLocationChanges(({ source, to }) => {
    state.current.failedShellTarget = undefined
    if (source !== 'app') {
      state.current.redirects.clear()
      state.current.attempt = undefined
    }
    invalidate(to)
  })
  const unsubscribeRequests = navigation.subscribeShellLocationRequests?.(invalidate)
  const unsubscribeFailures = navigation.subscribeShellLocationFailures?.((to) => failShellGate(state, to))
  return () => {
    unsubscribe()
    unsubscribeRequests?.()
    unsubscribeFailures?.()
  }
}

function subscribeTraversalRevision(
  navigation: SyncedNavigationApi,
  state: RefObject<GateState>,
  setRevision: SetRevision
) {
  if (navigation.entrypoint !== 'app') return
  const unsubscribe = navigation.subscribeBrowserTraversals?.((phase, browserLocation) => {
    if (state.current.finished) return
    state.current.traversalPending = phase === 'start' || state.current.path !== createPath(browserLocation)
    state.current.revision += 1
    setRevision(state.current.revision)
  })
  if (!state.current.finished && !state.current.traversalPending && navigation.isBrowserTraversalPending?.()) {
    state.current.traversalPending = true
    state.current.revision += 1
  }
  return unsubscribe
}

function useTraversalRevision(
  navigation: SyncedNavigationApi,
  state: RefObject<GateState>,
  setRevision: SetRevision
): void {
  useInsertionEffect(
    () => subscribeTraversalRevision(navigation, state, setRevision),
    [
      navigation.entrypoint,
      navigation.subscribeBrowserTraversals,
      navigation.isBrowserTraversalPending,
      state,
      setRevision,
    ]
  )
}

function failShellGate(state: RefObject<GateState>, location: Location): void {
  const target = createPath(location)
  if (state.current.finished || state.current.route !== routeId(location) || state.current.failedShellTarget === target)
    return
  state.current.failedShellTarget = target
  void publishRevertNavigation().catch((error: unknown) =>
    gateLogger.error('Could not complete Shell guard check:', error)
  )
}
