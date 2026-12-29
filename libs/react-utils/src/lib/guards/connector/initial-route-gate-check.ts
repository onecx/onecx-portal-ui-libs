import { useEffect } from 'react'
import { createPath, type Location } from 'react-router'
import { MAX_REDIRECT_DEPTH, resolveGuardRedirect } from '@onecx/react-webcomponents'
import { GUARD_MODE } from '../model/guard-navigation.model'
import type { GuardsRegistry } from './guards-registry'
import {
  gateLogger,
  publishRevertNavigation,
  routeId,
  type Check,
  type GateCheckOptions,
  type SettleOptions,
} from './initial-route-gate.model'

export function useGateCheck({
  entrypoint,
  registry,
  location,
  revision,
  state,
  approve,
  redirect,
  appBasePath,
}: GateCheckOptions): void {
  const route = routeId(location)
  useEffect(
    () => startCheck({ entrypoint, registry, location, revision, state, approve, redirect, appBasePath }, route),
    [entrypoint, registry, location, route, revision, state, approve, redirect, appBasePath]
  )
}

function isCheckDue({ entrypoint, state, revision }: GateCheckOptions, route: string): boolean {
  return (
    entrypoint === 'app' &&
    !state.current.finished &&
    !state.current.traversalPending &&
    state.current.route === route &&
    state.current.revision === revision
  )
}

function startCheck(options: GateCheckOptions, route: string): (() => void) | undefined {
  if (!isCheckDue(options, route)) return
  const { state, registry, location, revision } = options
  if (state.current.check?.route !== route || state.current.check.revision !== revision) {
    state.current.check = createCheck({ registry, location, route, revision })
  }
  const activeCheck = state.current.check
  let active = true
  void activeCheck.verdict.then((allowed) => {
    if (active) settleCheck({ ...options, activeCheck, allowed, url: createPath(location), isActive: () => active })
  })
  return () => {
    active = false
  }
}

function createCheck({
  registry,
  location,
  route,
  revision,
}: {
  registry: GuardsRegistry
  location: Location
  route: string
  revision: number
}): Check {
  const verdict = registry.canActivateWithRedirect(GUARD_MODE.INITIAL_ROUTER_SYNC, location).catch((error: unknown) => {
    gateLogger.warn('Initial guard check failed, denying navigation:', error)
    return false
  })
  return { route, revision, verdict, reverted: false }
}

function settleCheck(options: SettleOptions): void {
  const { state, activeCheck, allowed, approve } = options
  const { route, revision } = activeCheck
  if (state.current.revision !== revision || state.current.route !== route) return
  if (allowed === true) {
    approve({ route, revision })
  } else {
    activeCheck.redirect ??= tryRedirect(options)
    if (activeCheck.redirect) {
      void activeCheck.redirect.then((result) => {
        if (result === 'denied' && options.isActive()) revertCheck(options)
      })
    } else {
      revertCheck(options)
    }
  }
}

function tryRedirect({
  state,
  allowed,
  appBasePath,
  url,
  redirect,
}: SettleOptions): Promise<'applied' | 'denied'> | undefined {
  if (typeof allowed !== 'object' || !redirect) return undefined
  const destination = resolveGuardRedirect(allowed, appBasePath)
  const attempt = state.current.attempt
  if (destination && attempt?.source === url && attempt.destination === destination) return attempt.outcome
  state.current.redirects.add(url)
  if (!destination || state.current.redirects.has(destination) || state.current.redirects.size >= MAX_REDIRECT_DEPTH) return undefined
  // The async function runs `redirect` synchronously and turns a synchronous throw into a rejection.
  const outcome = runRedirect(redirect, destination).catch(redirectFailure)
  state.current.attempt = { source: url, destination, outcome }
  return outcome
}

async function runRedirect(
  redirect: (destination: string) => Promise<'applied' | 'denied'>,
  destination: string
): Promise<'applied' | 'denied'> {
  return redirect(destination)
}

function redirectFailure(error: unknown): 'denied' {
  gateLogger.warn('Initial redirect failed, denying navigation:', error)
  return 'denied'
}

function revertCheck({ state, activeCheck }: SettleOptions): void {
  if (
    activeCheck.reverted ||
    state.current.route !== activeCheck.route ||
    state.current.revision !== activeCheck.revision
  )
    return
  activeCheck.reverted = true
  gateLogger.warn('Initial router sync failed, reverting navigation.')
  void publishRevertNavigation().catch((error: unknown) =>
    gateLogger.error('Could not complete initial guard check:', error)
  )
}
