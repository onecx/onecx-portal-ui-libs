import { createLogger } from '../utils/logger.utils'
import { readBrowserEntry, sameBrowserEntry, type BrowserEntry } from './browser-entry'

/** Identifies a traversal rollback or a location changed by another navigation. */
export type TraversalEndReason = 'restored' | 'changed'
/** A participant's vote: allow, deny, or restore and then redirect. */
export type TraversalVerdict = boolean | 'redirect'

interface TraversalParticipant {
  begin(): Promise<TraversalVerdict>[]
  settle(options: { publish: boolean; claimPublication: (publish: () => void) => boolean }): boolean
  changed?(): void
  end?(reason?: TraversalEndReason, restoredFrom?: BrowserEntry): void
  redirect?(): void
}

interface Registration {
  participant: TraversalParticipant
  removed: Promise<true>
  remove: () => void
}

interface ParticipantCheck {
  registration: Registration
  result: Promise<TraversalVerdict>
}

interface DeferredDecision {
  id: number
  target: BrowserEntry
  results: () => TraversalVerdict[]
}

const logger = createLogger('BrowserTraversal')
const participants = new Set<Registration>()
const holds = new Set<object>()
let agreed: BrowserEntry | undefined
let generation = 0
let pendingEntry: BrowserEntry | undefined
let settlingEntry: BrowserEntry | undefined
let restoringUrl: string | undefined
let deferredDecision: DeferredDecision | undefined

/** Records a newer app or Shell navigation and invalidates a pending browser traversal. */
export function rememberBrowserEntry(): void {
  const wasPending = pendingEntry !== undefined
  agreed = readBrowserEntry()
  generation += 1
  pendingEntry = undefined
  clearHolds()
  if (wasPending) endParticipants()
}

/** Invalidates an older traversal after a document navigation has been initiated. */
export function discardPendingBrowserTraversal(): void {
  if (pendingEntry === undefined) return
  generation += 1
  pendingEntry = undefined
  clearHolds()
  endParticipants()
}

/** Returns whether a Shell announcement merely echoes the traversal being checked. */
export function isPendingBrowserEntry(entry: BrowserEntry): boolean {
  return (
    restoringUrl === entry.url ||
    !!(pendingEntry && sameBrowserEntry(pendingEntry, entry)) ||
    !!(settlingEntry && sameBrowserEntry(settlingEntry, entry))
  )
}

/** Returns whether browser traversal checks are currently outstanding. */
export function isBrowserTraversalPending(): boolean {
  return pendingEntry !== undefined
}

function clearHolds(): void {
  holds.clear()
  deferredDecision = undefined
}

/** Delays the current traversal decision while a newer app navigation is checked. */
export function holdPendingBrowserTraversal(): () => void {
  if (pendingEntry === undefined) return () => undefined
  const hold = {}
  holds.add(hold)
  return () => {
    if (!holds.delete(hold) || holds.size || !deferredDecision) return
    const { id, target, results } = deferredDecision
    deferredDecision = undefined
    finishTraversal(id, target, results)
  }
}

function settleParticipants(options: { publish: boolean }): void {
  let claimed = !options.publish
  const claimPublication = (publish: () => void) => {
    if (claimed) return false
    claimed = true
    try {
      publish()
    } catch (error) {
      logger.error('Could not publish browser traversal:', error)
    }
    return true
  }
  for (const { participant } of participants) {
    try {
      if (participant.settle({ publish: !claimed, claimPublication })) claimed = true
    } catch (error) {
      logger.error('Could not settle a router after browser traversal:', error)
    }
  }
}

function forEachParticipant(notify: (participant: TraversalParticipant) => void, failure: string): void {
  for (const { participant } of participants) {
    try {
      notify(participant)
    } catch (error) {
      logger.error(failure, error)
    }
  }
}

function endParticipants(reason?: TraversalEndReason, restoredFrom?: BrowserEntry): void {
  forEachParticipant((participant) => participant.end?.(reason, restoredFrom), 'Could not end browser traversal:')
}

function restoreRejectedTraversal(results: TraversalVerdict[]): boolean {
  if (results.every((verdict) => verdict === true) || !agreed) return false
  try {
    restoringUrl = agreed.url
    window.history.replaceState(agreed.state, '', agreed.url)
    return true
  } catch (error) {
    logger.error('Could not restore a rejected browser traversal; following the browser location:', error)
    return false
  } finally {
    restoringUrl = undefined
  }
}

function finishRejectedTraversal(results: () => TraversalVerdict[], restoredFrom: BrowserEntry | undefined): boolean {
  const verdicts = results()
  if (!restoreRejectedTraversal(verdicts)) return false
  // A denial or a newer own navigation that holds the traversal takes precedence over every redirect.
  const redirect = holds.size === 0 && !verdicts.includes(false)
  pendingEntry = undefined
  agreed = readBrowserEntry()
  clearHolds()
  endParticipants('restored', restoredFrom)
  if (redirect) forEachParticipant((participant) => participant.redirect?.(), 'Could not redirect a browser traversal:')
  return true
}

function followChangedTraversal(): void {
  pendingEntry = undefined
  clearHolds()
  logger.warn('Browser location changed while traversal guards were pending; discarding their result.')
  agreed = readBrowserEntry()
  forEachParticipant((participant) => participant.changed?.(), 'Could not check changed browser location:')
  endParticipants('changed')
}

function finishTraversal(id: number, target: BrowserEntry, results: () => TraversalVerdict[]): void {
  if (id !== generation) return
  if (!sameBrowserEntry(readBrowserEntry(), target)) {
    followChangedTraversal()
    return
  }
  const restoredFrom = agreed
  if (finishRejectedTraversal(results, restoredFrom)) return
  if (holds.size) {
    deferredDecision = { id, target, results }
    return
  }
  pendingEntry = undefined
  agreed = readBrowserEntry()
  settlingEntry = target
  try {
    settleParticipants({ publish: true })
  } finally {
    settlingEntry = undefined
  }
  endParticipants()
}

function collectChecks(): ParticipantCheck[] {
  return [...participants].flatMap((registration) => {
    try {
      return registration.participant.begin().map((result) => ({ registration, result }))
    } catch (error) {
      logger.error('Could not start browser traversal guard; denying navigation:', error)
      return [{ registration, result: Promise.resolve(false) }]
    }
  })
}

function awaitCheck({ registration, result }: ParticipantCheck): Promise<TraversalVerdict> {
  const verdict = result.catch((error: unknown) => {
    logger.error('Browser traversal guard failed; denying navigation:', error)
    return false
  })
  return Promise.race([verdict, registration.removed])
}

function activeResults(checks: ParticipantCheck[], results: TraversalVerdict[]): TraversalVerdict[] {
  return results.map((result, index) => (participants.has(checks[index].registration) ? result : true))
}

function onPopState(): void {
  const id = ++generation
  clearHolds()
  const target = readBrowserEntry()
  pendingEntry = target
  const checks = collectChecks()
  if (checks.length === 0) {
    finishTraversal(id, target, () => [])
    return
  }
  Promise.all(checks.map(awaitCheck))
    .then((results) => finishTraversal(id, target, () => activeResults(checks, results)))
    .catch((error: unknown) => {
      logger.error('Browser traversal guard failed; denying navigation:', error)
      finishTraversal(id, target, () => [false])
    })
}

/** Shares one browser traversal decision between the mounted React routers. */
export function registerBrowserTraversal(participant: TraversalParticipant): () => void {
  if (participants.size === 0) {
    agreed = readBrowserEntry()
    window.addEventListener('popstate', onPopState)
  }
  // The promise executor runs synchronously, so `remove` is assigned before it is read.
  let remove!: () => void
  const removed = new Promise<true>((resolve) => {
    remove = () => resolve(true)
  })
  const registration = { participant, removed, remove }
  participants.add(registration)
  return () => {
    if (!participants.delete(registration)) return
    registration.remove()
    if (participants.size === 0) {
      window.removeEventListener('popstate', onPopState)
      agreed = undefined
      pendingEntry = undefined
      generation += 1
      clearHolds()
    }
  }
}
