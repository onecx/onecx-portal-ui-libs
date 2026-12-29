import type { MutableRefObject } from 'react'
import { createPath, NavigationType, type Location, type Navigator, type To } from 'react-router'
import { discardPendingBrowserTraversal, holdPendingBrowserTraversal } from './browser-traversal'
import { readBrowserEntry } from './browser-entry'
import { resolveGuardRedirect, type GuardRedirect } from './guard-redirect'
import { completeImmediateNavigation, startGuardedNavigation } from './guarded-navigation'
import { createNavigationWriter, type NavigationWrite } from './navigation-writer'
import type { NavigationActivity, NavigationOutcome } from './navigation-activity'
import { replaceNavigationHold } from './run-guarded-navigation'
import { appRequestMatchesBrowser, resumeShellAfterDenial, type ShellRequestState } from './shell-request-state'
import type { ShellRequestListeners } from './shell-request-listeners'
import type { SyncedNavigationGuard, SyncedNavigationRequest } from './syncedNavigation'

interface SyncedNavigatorOptions {
  activity: NavigationActivity
  appBasePath: MutableRefObject<string | undefined>
  redirectBasePath: string | undefined
  active: MutableRefObject<boolean>
  hold: MutableRefObject<(() => void) | undefined>
  latestRequest: MutableRefObject<number>
  appliedLocation: MutableRefObject<Location>
  knownUrl: MutableRefObject<string>
  guards: MutableRefObject<{ guard: SyncedNavigationGuard }[]>
  shellState: ShellRequestState
  shellListeners: ShellRequestListeners
  readEntry: () => { idx?: unknown } | null
  readLocation: () => Location
  readShellLocation: () => Location
  createKey: () => string
  createHref: (to: To) => string
  encode: (to: To) => Pick<Location, 'pathname' | 'search' | 'hash'>
  toUrl: (location: Pick<Location, 'pathname' | 'search' | 'hash'>) => string
  applyLocation: (action: NavigationType.Push | NavigationType.Replace, location: Location) => void
  onError: (error: unknown) => void
}

interface NavigationRun {
  options: SyncedNavigatorOptions
  write: (options: NavigationWrite) => boolean
  details: NavigationWrite
}

interface NavigationState {
  requestId: number
  pending: ReturnType<NavigationActivity['start']>
  release: () => void
  outcome: Promise<NavigationOutcome>
  trail: string[]
}

/** Router navigator that also exposes the redirects used by Shell checks and browser traversals. */
export interface SyncedNavigator extends Navigator {
  replaceWithResult: (url: string) => Promise<NavigationOutcome>
  replaceShellRedirect: (url: string, trail: string[]) => Promise<NavigationOutcome>
  replaceTraversalRedirect: (redirect: GuardRedirect, trail: string[]) => Promise<NavigationOutcome>
}

type Navigate = (details: NavigationWrite) => Promise<NavigationOutcome>

/** Creates the router navigator and coordinates guarded writes with Shell checks and traversals. */
export function createSyncedNavigator(options: SyncedNavigatorOptions): SyncedNavigator {
  const write = createWriter(options)
  const navigate: Navigate = (details) => navigateWithGuards({ options, write, details })
  return {
    createHref: options.createHref,
    encodeLocation: options.encode,
    go: (delta) => window.history.go(delta),
    push: (to, usr) => {
      void navigate({ action: NavigationType.Push, to, usr })
    },
    replace: (to, usr) => {
      void navigate({ action: NavigationType.Replace, to, usr })
    },
    replaceWithResult: (url) => navigate({ action: NavigationType.Replace, to: url, usr: null }),
    replaceShellRedirect: (url, trail) => navigate({ action: NavigationType.Replace, to: url, usr: null, trail }),
    replaceTraversalRedirect: createTraversalRedirect(options, navigate),
  }
}

function createTraversalRedirect(
  options: SyncedNavigatorOptions,
  navigate: Navigate
): SyncedNavigator['replaceTraversalRedirect'] {
  return (redirect, trail) => {
    const url = resolveGuardRedirect(redirect, options.appBasePath.current ?? options.redirectBasePath)
    if (url === undefined) return Promise.resolve('denied')
    return navigate({ action: NavigationType.Replace, to: url, usr: null, trail })
  }
}

function createWriter(options: SyncedNavigatorOptions): (details: NavigationWrite) => boolean {
  const writeHistory = createNavigationWriter({
    readEntry: options.readEntry,
    createKey: options.createKey,
    createHref: options.createHref,
    encode: options.encode,
    onWrite: (action) => {
      options.knownUrl.current = options.toUrl(window.location)
      options.applyLocation(action, options.readLocation())
    },
    onDocumentNavigation: () => {
      options.activity.finishCurrent('applied')
      discardPendingBrowserTraversal()
    },
  })
  return (details) => {
    options.shellState.writing = true
    try {
      return writeHistory(details)
    } finally {
      options.shellState.writing = false
    }
  }
}

function beginNavigation({ options, details }: NavigationRun): NavigationState {
  const release = replaceNavigationHold(options.hold, holdPendingBrowserTraversal())
  const requestId = ++options.latestRequest.current
  options.shellState.appRequest = { ...readBrowserEntry(), requestId }
  const pending = options.activity.start()
  const outcome = options.activity.follow(pending)
  void outcome.then(() => {
    if (options.shellState.appRequest?.requestId === requestId) options.shellState.appRequest = undefined
  })
  if (!details.trail)
    resumeShellAfterDenial({
      result: outcome,
      isCurrent: () => requestId === options.latestRequest.current,
      state: options.shellState,
    })
  return { requestId, pending, release, outcome, trail: details.trail ?? [] }
}

function navigateWithGuards(run: NavigationRun): Promise<NavigationOutcome> {
  const { options, details, write } = run
  if (!options.active.current) return Promise.resolve('denied')
  const state = beginNavigation(run)
  const guards = options.guards.current.map(({ guard }) => guard)
  if (!guards.length) {
    completeImmediateNavigation({
      activity: options.activity,
      pending: state.pending,
      release: state.release,
      write: () => write({ ...details, trail: state.trail }),
    })
  } else {
    startGuardedWrite({ run, state, guards })
  }
  return state.outcome
}

interface GuardedWrite {
  run: NavigationRun
  state: NavigationState
  guards: SyncedNavigationGuard[]
}

function startGuardedWrite({ run, state, guards }: GuardedWrite): void {
  const { options, details } = run
  void startGuardedNavigation({
    activity: options.activity,
    pending: state.pending,
    release: state.release,
    guards,
    appBasePath: options.appBasePath.current ?? options.redirectBasePath,
    encode: options.encode,
    redirectTrail: details.trail,
    onRedirectTrail: (trail) => {
      state.trail = trail
    },
    request: () => createNavigationRequest(run),
    isCurrent: () => isCurrentNavigation(options, state),
    write: (target, request) => writeGuardedTarget(run, state, { target, request }),
    onObsolete: () => notifyObsoleteNavigation(options, state),
    onError: options.onError,
  })
}

function createNavigationRequest({ options, details }: NavigationRun): SyncedNavigationRequest {
  return {
    action: details.action === NavigationType.Push ? 'push' : 'replace',
    from: options.appliedLocation.current,
    to: { ...options.encode(details.to), state: details.usr ?? null, key: '' },
  }
}

function isCurrentNavigation(options: SyncedNavigatorOptions, state: NavigationState): boolean {
  return (
    options.active.current &&
    state.requestId === options.latestRequest.current &&
    appRequestMatchesBrowser(options.shellState)
  )
}

function writeGuardedTarget(
  { details, write }: NavigationRun,
  state: NavigationState,
  { target, request }: { target: Location; request: SyncedNavigationRequest }
): boolean {
  return write({
    ...details,
    to: createPath(target),
    usr: target === request.to ? details.usr : target.state,
    trail: state.trail,
  })
}

function notifyObsoleteNavigation(options: SyncedNavigatorOptions, state: NavigationState): void {
  if (state.requestId !== options.latestRequest.current || appRequestMatchesBrowser(options.shellState)) return
  options.latestRequest.current += 1
  options.shellState.unapplied = true
  options.shellListeners.notify(options.readShellLocation())
}
