import type { MutableRefObject } from 'react'
import { NavigationType, type Location } from 'react-router'
import type { CurrentLocationTopic } from '@onecx/integration-interface'
import { getLocation } from '@onecx/accelerator'
import { createLogger } from '../utils/logger.utils'
import { isBrowserTraversalPending, isPendingBrowserEntry, rememberBrowserEntry } from './browser-traversal'
import { readBrowserEntry, sameBrowserEntry, type BrowserEntry } from './browser-entry'
import { followShellLocation } from './follow-shell-location'
import type { NavigationActivity, NavigationOutcome } from './navigation-activity'
import { appRequestMatchesBrowser, type ShellRequestState } from './shell-request-state'
import { useShellLocationSubscription } from './shell-location-subscription'
import type { SyncedShellGuard } from './syncedNavigation'
import { isInsideAppBase } from './useResolvedApp'

export { readRedirectTrail } from './redirect-trail'
export type { ShellRequestState } from './shell-request-state'
export { ShellRequestListeners } from './shell-request-listeners'

interface ShellLocationOptions {
  topic: CurrentLocationTopic
  appBase: MutableRefObject<string | undefined>
  knownUrl: MutableRefObject<string>
  observedEntry: MutableRefObject<BrowserEntry>
  appliedLocation: MutableRefObject<Location>
  latestRequest: MutableRefObject<number>
  guards: MutableRefObject<{ guard: SyncedShellGuard }[]>
  redirectBasePath: string | undefined
  readLocation: () => Location
  toShellUrl: (url: string) => string | undefined
  deferLocation: (source: 'shell', location: Location) => boolean
  applyLocation: (source: 'shell', action: NavigationType, location: Location) => void
  redirect: (url: string, trail: string[]) => Promise<NavigationOutcome>
  readRedirectTrail: () => string[]
  shellState: ShellRequestState
  notifyRequest: (location: Location) => void
  notifyFailure: (location: Location) => void
  activity: NavigationActivity
}

interface ActiveShellCheck {
  options: ShellLocationOptions
  isActive: () => boolean
  target: BrowserEntry
  requestId: number
  pending: ReturnType<NavigationActivity['start']>
  to: Location
}

const logger = createLogger('RouterSync')
const browserUrl = () => `${window.location.pathname}${window.location.search}${window.location.hash}`

export const getDeploymentPrefix = () => {
  const deploymentPath = getLocation().deploymentPath
  return deploymentPath.endsWith('/') ? deploymentPath : `${deploymentPath}/`
}

export const toShellUrl = (routerUrl: string) => {
  const prefix = getDeploymentPrefix()
  return routerUrl.startsWith(prefix) ? routerUrl.slice(prefix.length) : undefined
}

function isCurrentShellRequest(options: ShellLocationOptions, entry: BrowserEntry): boolean {
  const { shellState } = options
  return (
    (appRequestMatchesBrowser(shellState) && shellState.appRequest?.requestId === options.latestRequest.current) ||
    (!!shellState.active &&
      sameBrowserEntry(entry, shellState.active) &&
      shellState.active.requestId === options.latestRequest.current)
  )
}

function isUnchangedShellLocation(options: ShellLocationOptions, target: string): boolean {
  const { shellState } = options
  return target === options.knownUrl.current && !shellState.pending && !shellState.unapplied
}

function checkShellLocation(options: ShellLocationOptions, isActive: () => boolean): void {
  const entry = readBrowserEntry()
  const target = entry.url
  if (isPendingBrowserEntry(entry) || options.deferLocation('shell', options.readLocation())) return
  if (options.toShellUrl(window.location.pathname) === undefined) {
    logger.warn('ignored browser URL outside the deployment path:', target)
    settleForeignLocation(options, target)
    return
  }
  if (!isInsideAppBase(window.location.pathname, options.appBase.current)) {
    if (target !== options.knownUrl.current) logger.debug('ignored browser URL outside the app base:', target)
    settleForeignLocation(options, target)
    return
  }
  if (isCurrentShellRequest(options, entry) || isUnchangedShellLocation(options, target)) return
  beginShellCheck(options, isActive, entry)
}

function settleForeignLocation(options: ShellLocationOptions, target: string): void {
  const { shellState } = options
  if (
    appRequestMatchesBrowser(shellState) ||
    (target === options.knownUrl.current && !shellState.pending && !shellState.unapplied)
  )
    return
  clearShellCheck(shellState)
  shellState.unapplied = true
  options.activity.finishCurrent('denied')
}

function observeShellRequest(options: ShellLocationOptions, source: 'notification' | 'changed-traversal'): void {
  const entry = readBrowserEntry()
  const target = entry.url
  if (
    options.shellState.writing ||
    isPendingBrowserEntry(entry) ||
    (source === 'notification' && sameBrowserEntry(entry, options.observedEntry.current))
  )
    return
  options.observedEntry.current = entry
  options.latestRequest.current += 1
  rememberBrowserEntry()
  options.shellState.pending = target
  options.shellState.active = undefined
  options.shellState.unapplied = true
  options.notifyRequest(options.readLocation())
  if (
    options.toShellUrl(window.location.pathname) === undefined ||
    !isInsideAppBase(window.location.pathname, options.appBase.current)
  ) {
    options.activity.finishCurrent('denied')
  } else {
    options.activity.start()
  }
}

function deferChangedShellForNewerOwnRequest(options: ShellLocationOptions): boolean {
  const { appRequest } = options.shellState
  const target = browserUrl()
  if (appRequest?.requestId !== options.latestRequest.current || !appRequestMatchesBrowser(options.shellState))
    return false
  options.observedEntry.current = readBrowserEntry()
  options.shellState.pending = target
  options.shellState.active = undefined
  options.shellState.unapplied = true
  options.notifyRequest(options.readLocation())
  return true
}

function reconcileSupersedingTraversal(options: ShellLocationOptions): void {
  if (!isBrowserTraversalPending() || isPendingBrowserEntry(readBrowserEntry())) return
  if (deferChangedShellForNewerOwnRequest(options)) {
    rememberBrowserEntry()
    return
  }
  observeShellRequest(options, 'changed-traversal')
}

function beginShellCheck(options: ShellLocationOptions, isActive: () => boolean, target: BrowserEntry): void {
  const requestId = ++options.latestRequest.current
  const pending = options.activity.start()
  const to = options.readLocation()
  options.shellState.pending = target.url
  options.shellState.unapplied = true
  options.shellState.active = { ...target, requestId }
  options.notifyRequest(to)
  runShellCheck({ options, isActive, target, requestId, pending, to })
}

function clearShellCheck(state: ShellRequestState): void {
  state.pending = undefined
  state.active = undefined
}

function reportShellFailure({ options, isActive, target, to }: ActiveShellCheck): void {
  if (isActive() && sameBrowserEntry(readBrowserEntry(), target) && !options.shellState.pending)
    options.notifyFailure(to)
}

function rejectRedirectIfCurrent(check: ActiveShellCheck, requestId: number): void {
  if (requestId !== check.options.latestRequest.current) return
  clearShellCheck(check.options.shellState)
  reportShellFailure(check)
}

function watchShellRedirect(check: ActiveShellCheck, requestId: number, outcome: Promise<NavigationOutcome>): void {
  void outcome
    .then((result) => {
      if (result === 'denied') rejectRedirectIfCurrent(check, requestId)
    })
    .catch((error: unknown) => {
      rejectRedirectIfCurrent(check, requestId)
      logger.error('Shell redirect failed:', error)
    })
}

function startShellRedirect(check: ActiveShellCheck, url: string, trail: string[]): Promise<NavigationOutcome> {
  try {
    const outcome = check.options.redirect(url, trail)
    const requestId = check.options.latestRequest.current
    if (check.options.shellState.pending === check.target.url) {
      check.options.shellState.active = { ...check.target, requestId }
    }
    watchShellRedirect(check, requestId, outcome)
    return outcome
  } catch (error) {
    clearShellCheck(check.options.shellState)
    reportShellFailure(check)
    logger.error('Shell redirect failed:', error)
    return Promise.resolve('denied')
  }
}

function runShellCheck(check: ActiveShellCheck): void {
  const { options, isActive, target, requestId, pending, to } = check
  const shellState = options.shellState
  followShellLocation({
    from: options.appliedLocation.current,
    to,
    guards: options.guards.current.map(({ guard }) => guard),
    redirectBasePath: options.redirectBasePath,
    redirectTrail: options.readRedirectTrail(),
    isCurrent: () =>
      isActive() && requestId === options.latestRequest.current && sameBrowserEntry(readBrowserEntry(), target),
    apply: () => {
      clearShellCheck(shellState)
      options.knownUrl.current = target.url
      options.applyLocation('shell', NavigationType.Pop, to)
    },
    redirect: (url, trail) => startShellRedirect(check, url, trail),
    reject: () => {
      clearShellCheck(shellState)
      options.activity.finish(pending, 'denied')
      reportShellFailure(check)
    },
    onError: (error) => logger.error('Shell guard failed:', error),
  })
}

/** Follows coalesced Shell notifications only after their guards settle. */
export function useShellLocation(options: ShellLocationOptions): void {
  useShellLocationSubscription({
    topic: options.topic,
    shellState: options.shellState,
    latestOptions: options,
    reconcileSupersedingTraversal,
    checkShellLocation,
    deferChangedShellForNewerOwnRequest,
    observeShellRequest,
  })
}
