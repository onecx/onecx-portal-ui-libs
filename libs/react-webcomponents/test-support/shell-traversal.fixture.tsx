import { useInsertionEffect } from 'react'
import { useLocation, useNavigate } from 'react-router'
import {
  useSyncedNavigation,
  type SyncedNavigationGuard,
  type SyncedShellGuard,
} from '../src/lib/contexts/syncedNavigation'
import { base } from './synced-location-scoping.fixture'

function useTraversalGuards(traversal: SyncedNavigationGuard, shell: SyncedShellGuard): void {
  const navigation = useSyncedNavigation()
  useInsertionEffect(() => {
    const unsubscribeNavigation = navigation.registerNavigationGuard(traversal)
    const unsubscribeShell = navigation.registerShellGuard?.(shell)
    return () => {
      unsubscribeNavigation()
      unsubscribeShell?.()
    }
  }, [navigation, traversal, shell])
}

export function ShellTraversalPage({
  traversal,
  shell,
  id = 'page',
}: Readonly<{
  traversal: SyncedNavigationGuard
  shell: SyncedShellGuard
  id?: string
}>) {
  const location = useLocation()
  const navigate = useNavigate()
  useTraversalGuards(traversal, shell)
  return (
    <>
      <output data-testid={id}>{location.pathname}</output>
      <button onClick={() => navigate(`${base}/new`)}>{id === 'page' ? 'Navigate' : `Navigate ${id}`}</button>
    </>
  )
}
