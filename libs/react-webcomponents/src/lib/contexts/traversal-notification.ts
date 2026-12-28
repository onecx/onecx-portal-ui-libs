import type { Location } from 'react-router'
import { createLogger } from '../utils/logger.utils'
import { readBrowserEntry, sameBrowserEntry, type BrowserEntry } from './browser-entry'
import { readBrowserLocation } from './browser-location'
import type { ShellRequestState } from './shell-request-state'

const logger = createLogger('RouterSync')

/** Registered listener of browser traversal phases. */
export type TraversalListener = { listener: (phase: 'start' | 'end', location: Location) => void }

/** State touched when a browser traversal starts or ends. */
export interface TraversalNotificationOptions {
  phase: 'start' | 'end'
  reason?: 'restored' | 'changed'
  restoredFrom?: BrowserEntry
  observedEntry: { current: BrowserEntry }
  appliedEntry: { current: BrowserEntry }
  latestRequest: { current: number }
  shellState: ShellRequestState
}

/** Updates the observed entry and the pending app request after a traversal restored an entry. */
export function updateRestoredTraversalState(options: TraversalNotificationOptions): void {
  const { phase, reason, restoredFrom, observedEntry, appliedEntry, latestRequest, shellState } = options
  const alreadyApplied = !!restoredFrom && sameBrowserEntry(appliedEntry.current, restoredFrom)
  if (phase === 'end' && reason === 'restored') {
    observedEntry.current = readBrowserEntry()
    if (alreadyApplied) appliedEntry.current = observedEntry.current
  }
  if (phase !== 'end' || reason !== 'restored' || shellState.appRequest?.requestId !== latestRequest.current) return
  Object.assign(shellState.appRequest, readBrowserEntry())
  if (!alreadyApplied) {
    shellState.pending = shellState.appRequest.url
    shellState.unapplied = true
  }
}

/** Notifies every traversal listener, logging listeners that throw. */
export function notifyTraversalListeners(phase: 'start' | 'end', listeners: TraversalListener[]): void {
  for (const { listener } of listeners) {
    try {
      listener(phase, readBrowserLocation())
    } catch (error) {
      logger.error('browser traversal listener failed:', error)
    }
  }
}
