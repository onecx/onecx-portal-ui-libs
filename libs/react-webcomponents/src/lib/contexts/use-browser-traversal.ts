import { useLayoutEffect, useRef, type MutableRefObject } from 'react'
import { createPath, NavigationType, type Location } from 'react-router'
import type { CurrentLocationTopic } from '@onecx/integration-interface'
import { createLogger } from '../utils/logger.utils'
import { registerBrowserTraversal, type TraversalEndReason, type TraversalVerdict } from './browser-traversal'
import { readBrowserEntry, type BrowserEntry } from './browser-entry'
import type { GuardRedirect } from './guard-redirect'
import { runNavigationGuard } from './run-navigation-guard'
import type {
  BrowserTraversalPublicationFailure,
  SyncedNavigationGuard,
  SyncedNavigationRequest,
} from './syncedNavigation'
import { isInsideAppBase } from './useResolvedApp'
import type { NavigationActivity } from './navigation-activity'

interface TraversalOptions {
  appliedLocation: MutableRefObject<Location>
  latestRequest: MutableRefObject<number>
  guards: MutableRefObject<{ guard: SyncedNavigationGuard }[]>
  knownUrl: MutableRefObject<string>
  observedEntry: MutableRefObject<BrowserEntry>
  appBasePath: MutableRefObject<string | undefined>
  readLocation: () => Location
  toShellUrl: (url: string) => string | undefined
  currentLocation: CurrentLocationTopic
  applyLocation: (source: 'browser' | 'browser-silent', action: NavigationType, location: Location) => void
  deferLocation: (source: 'browser', location: Location) => boolean
  notifyTraversal: (phase: 'start' | 'end', reason?: TraversalEndReason, restoredFrom?: BrowserEntry) => void
  followChangedLocation: () => void
  redirect: (redirect: GuardRedirect, trail: string[]) => unknown
  reportPublicationFailure: (failure: BrowserTraversalPublicationFailure) => void
  activity: NavigationActivity
}

interface SettlementOptions {
  publish: boolean
  claimPublication: (publish: () => void) => boolean
}

interface ParticipantState {
  activity?: ReturnType<NavigationActivity['start']>
  traversedUrl?: string
  requestId?: number
  redirects: (GuardRedirect | undefined)[]
}

const logger = createLogger('BrowserTraversal')

function publishLocation(options: TraversalOptions, url: string): void {
  let delivery: Promise<void>
  try {
    delivery = options.currentLocation.publish({ url, isFirst: false })
  } catch (error) {
    options.reportPublicationFailure({ url, error, phase: 'synchronous', delivery: 'unknown' })
    throw error
  }
  void delivery.catch((error: unknown) => {
    logger.error('publish failed:', error)
    options.reportPublicationFailure({ url, error, phase: 'asynchronous', delivery: 'unknown' })
  })
}

function publishTraversal(options: TraversalOptions, decision: SettlementOptions, location: Location): boolean {
  if (!decision.publish) return false
  const { pathname, search, hash } = location
  const target = `${pathname}${search}${hash}`
  if (target === options.observedEntry.current.url) return false
  const url = options.toShellUrl(target)
  if (url === undefined) {
    logger.warn('not published, URL is outside the deployment path:', target)
    return false
  }
  return decision.claimPublication(() => publishLocation(options, url))
}

function beginTraversal(options: TraversalOptions, state: ParticipantState): Promise<TraversalVerdict>[] {
  const { latestRequest, appliedLocation, readLocation, guards, notifyTraversal } = options
  state.requestId = ++latestRequest.current
  state.activity = options.activity.start()
  notifyTraversal('start')
  const request: SyncedNavigationRequest = { action: 'pop', from: appliedLocation.current, to: readLocation() }
  const redirects: ParticipantState['redirects'] = []
  state.traversedUrl = createPath(request.to)
  state.redirects = redirects
  return guards.current.map(({ guard }, index) =>
    runNavigationGuard(guard, request).then((result) => {
      if (typeof result !== 'object') return result
      redirects[index] = result
      return 'redirect'
    })
  )
}

function redirectTraversal(options: TraversalOptions, state: ParticipantState): void {
  const redirect = state.redirects.find((candidate) => candidate !== undefined)
  state.redirects = []
  if (!redirect || state.traversedUrl === undefined || state.requestId !== options.latestRequest.current) return
  options.redirect(redirect, [state.traversedUrl])
}

function applySettledLocation(options: TraversalOptions, location: Location): void {
  const { pathname, search, hash } = window.location
  options.knownUrl.current = `${pathname}${search}${hash}`
  if (!isInsideAppBase(pathname, options.appBasePath.current)) {
    options.latestRequest.current += 1
    return
  }
  options.applyLocation('browser-silent', NavigationType.Pop, location)
}

/** Returns whether this router claimed the publication of the settled traversal. */
function settleTraversal(options: TraversalOptions, decision: SettlementOptions): boolean {
  options.activity.finishCurrent('applied')
  const entry = readBrowserEntry()
  const location = options.readLocation()
  const claimed = publishTraversal(options, decision, location)
  options.observedEntry.current = entry
  if (!options.deferLocation('browser', location)) applySettledLocation(options, location)
  return claimed
}

function createParticipant(getOptions: () => TraversalOptions) {
  const state: ParticipantState = { redirects: [] }
  return {
    begin: () => beginTraversal(getOptions(), state),
    redirect: () => redirectTraversal(getOptions(), state),
    settle: (decision: SettlementOptions) => settleTraversal(getOptions(), decision),
    changed: () => getOptions().followChangedLocation(),
    end: (reason?: TraversalEndReason, restoredFrom?: BrowserEntry) => {
      if (state.activity) getOptions().activity.finish(state.activity, 'denied')
      getOptions().notifyTraversal('end', reason, restoredFrom)
    },
  }
}

/** Connects a mounted router to the shared browser traversal decision. */
export function useBrowserTraversal(options: TraversalOptions): void {
  const latest = useRef(options)
  useLayoutEffect(() => {
    latest.current = options
  })
  useLayoutEffect(() => registerBrowserTraversal(createParticipant(() => latest.current)), [])
}
