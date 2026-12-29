import { base } from './synced-location-scoping.fixture'
import { useLayoutEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useSyncedNavigation, type SyncedNavigationGuard } from '../src/lib/contexts/syncedNavigation'

export function NavigationProbe({ guard }: Readonly<{ guard: SyncedNavigationGuard }>) {
  const { registerNavigationGuard } = useSyncedNavigation()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  useLayoutEffect(() => registerNavigationGuard(guard), [guard, registerNavigationGuard])
  return (
    <>
      <button onClick={() => navigate(`${base}/new`)}>Navigate</button>
      <output data-testid="page">{pathname}</output>
    </>
  )
}

export function TrackedNavigationProbe({ guard }: Readonly<{ guard: SyncedNavigationGuard }>) {
  const { registerNavigationGuard, replaceWithResult } = useSyncedNavigation()
  const [outcome, setOutcome] = useState('')
  const { pathname } = useLocation()
  useLayoutEffect(() => registerNavigationGuard(guard), [guard, registerNavigationGuard])
  return (
    <>
      <button
        onClick={() => {
          void replaceWithResult?.(`${base}/new`).then(setOutcome)
        }}
      >
        Track navigation
      </button>
      <output data-testid="page">{pathname}</output>
      <output data-testid="outcome">{outcome}</output>
    </>
  )
}

export function deferredVerdict() {
  let resolve: (allowed: boolean) => void = () => undefined
  const promise = new Promise<boolean>((complete) => {
    resolve = complete
  })
  return { promise, resolve }
}
