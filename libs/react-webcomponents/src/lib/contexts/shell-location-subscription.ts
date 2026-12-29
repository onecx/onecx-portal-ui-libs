import { useEffect, useLayoutEffect, useRef, type MutableRefObject } from 'react'
import type { CurrentLocationTopic, CurrentLocationTopicPayload } from '@onecx/integration-interface'
import type { ShellRequestState } from './shell-request-state'

interface SubscriptionState {
  active: boolean
  scheduled: boolean
}

interface ShellLocationCallbacks<T> {
  reconcileSupersedingTraversal: (options: T) => void
  checkShellLocation: (options: T, isActive: () => boolean) => void
  deferChangedShellForNewerOwnRequest: (options: T) => boolean
  observeShellRequest: (options: T, source: 'notification' | 'changed-traversal') => void
}

interface ShellLocationSubscriptionOptions<T> extends ShellLocationCallbacks<T> {
  topic: CurrentLocationTopic
  shellState: ShellRequestState
  latestOptions: T
}

interface ActiveSubscription<T> {
  topic: CurrentLocationTopic
  shellState: ShellRequestState
  latest: MutableRefObject<T>
  callbacks: MutableRefObject<ShellLocationCallbacks<T>>
}

interface SubscriptionCallbacks<T> {
  state: SubscriptionState
  latest: MutableRefObject<T>
  callbacks: MutableRefObject<ShellLocationCallbacks<T>>
}

interface NotificationOptions<T> extends SubscriptionCallbacks<T> {
  location: CurrentLocationTopicPayload
  retry: () => void
}

interface CleanupOptions {
  state: SubscriptionState
  shellState: ShellRequestState
  retry: () => void
  followChanged: () => void
  subscription: ReturnType<CurrentLocationTopic['subscribe']>
}

function createRetry<T>({ state, latest, callbacks }: SubscriptionCallbacks<T>): () => void {
  return () => {
    if (!state.active) return
    callbacks.current.reconcileSupersedingTraversal(latest.current)
    callbacks.current.checkShellLocation(latest.current, () => state.active)
  }
}

function createChangedLocationFollower<T>(
  { state, latest, callbacks }: SubscriptionCallbacks<T>,
  retry: () => void
): () => void {
  return () => {
    if (!state.active || callbacks.current.deferChangedShellForNewerOwnRequest(latest.current)) return
    callbacks.current.observeShellRequest(latest.current, 'changed-traversal')
    retry()
  }
}

function handleShellNotification<T>({ location, state, latest, callbacks, retry }: NotificationOptions<T>): void {
  if (!location.url) return
  callbacks.current.reconcileSupersedingTraversal(latest.current)
  callbacks.current.observeShellRequest(latest.current, 'notification')
  if (state.scheduled) return
  state.scheduled = true
  // Notifications of the same task share one check: the router reads window.location only when it runs,
  // so a burst of history writes is checked once, against its final URL.
  setTimeout(() => {
    state.scheduled = false
    retry()
  }, 0)
}

function cleanupShellSubscription({ state, shellState, retry, followChanged, subscription }: CleanupOptions): void {
  state.active = false
  if (shellState.retry === retry) shellState.retry = undefined
  if (shellState.followChanged === followChanged) shellState.followChanged = undefined
  subscription.unsubscribe()
}

function subscribeToShellLocation<T>({
  topic,
  shellState,
  latest,
  callbacks: callbackRef,
}: ActiveSubscription<T>): () => void {
  const state: SubscriptionState = { active: true, scheduled: false }
  const callbacks = { state, latest, callbacks: callbackRef }
  const retry = createRetry(callbacks)
  const followChanged = createChangedLocationFollower(callbacks, retry)
  shellState.retry = retry
  shellState.followChanged = followChanged
  const subscription = topic.subscribe((location) => handleShellNotification({ ...callbacks, location, retry }))
  return () => cleanupShellSubscription({ state, shellState, retry, followChanged, subscription })
}

export function useShellLocationSubscription<T>(options: ShellLocationSubscriptionOptions<T>): void {
  const { topic, shellState } = options
  const latest = useRef(options.latestOptions)
  const callbacks = useRef<ShellLocationCallbacks<T>>(options)
  useLayoutEffect(() => {
    latest.current = options.latestOptions
    callbacks.current = options
  })
  useEffect(() => subscribeToShellLocation({ topic, shellState, latest, callbacks }), [topic, shellState])
}
