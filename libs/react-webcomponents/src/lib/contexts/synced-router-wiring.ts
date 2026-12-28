import type { CurrentLocationTopic, CurrentMfeTopic } from '@onecx/integration-interface'
import { createLogger } from '../utils/logger.utils'
import {
  createHref,
  createKey,
  encodeLocation,
  readBrowserLocation,
  readHistoryEntry,
  readShellLocation,
  toUrl,
} from './browser-location'
import type { createSyncedNavigator, SyncedNavigator } from './create-synced-navigator'
import { notifyTraversalListeners, updateRestoredTraversalState } from './traversal-notification'
import type { ApplyRouterLocation } from './use-apply-location'
import type { useBrowserTraversal } from './use-browser-traversal'
import type { useResolvedApp } from './useResolvedApp'
import { readRedirectTrail, toShellUrl, type useShellLocation } from './use-shell-location'
import type { LocationRefs, NavigationControl, RouterRegistrations } from './synced-router-refs'
import type { BrowserTraversalPublicationFailure } from './syncedNavigation'

const logger = createLogger('RouterSync')

const browserLocationAccess = {
  readEntry: readHistoryEntry,
  readLocation: readBrowserLocation,
  readShellLocation,
  createKey,
  createHref,
  encode: encodeLocation,
  toUrl,
}

/** Everything a synced router shares between its navigator, browser traversals and Shell sync. */
export interface RouterWiring {
  location: LocationRefs
  control: NavigationControl
  registrations: RouterRegistrations
  app: ReturnType<typeof useResolvedApp>
  applyLocation: ApplyRouterLocation
  redirectBasePath: string | undefined
  currentLocation$: CurrentLocationTopic
  currentMfe$: CurrentMfeTopic | undefined
  reportPublicationFailure: (failure: BrowserTraversalPublicationFailure) => void
}

/** Builds the options of the router's navigator. */
export function toNavigatorOptions(wiring: RouterWiring): Parameters<typeof createSyncedNavigator>[0] {
  const { location, control, registrations, applyLocation } = wiring
  return {
    activity: control.activity,
    appBasePath: wiring.app.appBasePathRef,
    redirectBasePath: wiring.redirectBasePath,
    active: control.active,
    hold: control.hold,
    latestRequest: location.latestRequest,
    appliedLocation: location.appliedLocation,
    knownUrl: location.knownUrl,
    guards: registrations.guards,
    shellState: registrations.shellState,
    shellListeners: registrations.shellRequestListeners,
    ...browserLocationAccess,
    applyLocation: (action, nextLocation) => applyLocation('app', action, nextLocation),
    onError: (error) => logger.error('navigation failed:', error),
  }
}

function sharedLocationRefs({ location }: RouterWiring) {
  const { knownUrl, observedEntry, appliedLocation, latestRequest } = location
  return { knownUrl, observedEntry, appliedLocation, latestRequest }
}

/** Builds the options of the browser traversal handling. */
export function toBrowserTraversalOptions(
  wiring: RouterWiring,
  navigator: SyncedNavigator
): Parameters<typeof useBrowserTraversal>[0] {
  const { registrations, app } = wiring
  return {
    ...sharedLocationRefs(wiring),
    guards: registrations.guards,
    appBasePath: app.appBasePathRef,
    readLocation: readBrowserLocation,
    redirect: navigator.replaceTraversalRedirect,
    currentLocation: wiring.currentLocation$,
    toShellUrl,
    applyLocation: wiring.applyLocation,
    deferLocation: app.deferLocation,
    reportPublicationFailure: wiring.reportPublicationFailure,
    notifyTraversal: createTraversalNotifier(wiring),
    followChangedLocation: () => registrations.shellState.followChanged?.(),
    activity: wiring.control.activity,
  }
}

function createTraversalNotifier({
  location,
  registrations,
}: RouterWiring): Parameters<typeof useBrowserTraversal>[0]['notifyTraversal'] {
  return (phase, reason, restoredFrom) => {
    updateRestoredTraversalState({
      phase,
      reason,
      restoredFrom,
      observedEntry: location.observedEntry,
      appliedEntry: location.appliedEntry,
      latestRequest: location.latestRequest,
      shellState: registrations.shellState,
    })
    notifyTraversalListeners(phase, registrations.traversalListeners.current)
  }
}

/** Builds the options of the Shell location sync. */
export function toShellLocationOptions(
  wiring: RouterWiring,
  navigator: SyncedNavigator
): Parameters<typeof useShellLocation>[0] {
  const { registrations, app } = wiring
  return {
    topic: wiring.currentLocation$,
    appBase: app.appBasePathRef,
    ...sharedLocationRefs(wiring),
    guards: registrations.shellGuards,
    redirectBasePath: wiring.redirectBasePath,
    readLocation: readShellLocation,
    toShellUrl,
    deferLocation: app.deferLocation,
    applyLocation: wiring.applyLocation,
    redirect: navigator.replaceShellRedirect,
    readRedirectTrail,
    shellState: registrations.shellState,
    notifyRequest: registrations.shellRequestListeners.notify,
    notifyFailure: registrations.shellRequestListeners.notifyFailure,
    activity: wiring.control.activity,
  }
}
