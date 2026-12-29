import { useInsertionEffect } from 'react'
import type { SyncedNavigationApi } from '@onecx/react-webcomponents'
import { GUARD_MODE } from '../model/guard-navigation.model'
import { createLogger } from '../utils/logger.utils'
import type { GuardsRegistry } from './guards-registry'

const logger = createLogger('GuardsConnector')

/** Registers checks that run before the Shell destination is rendered. */
export function useShellLocationGuards(navigation: SyncedNavigationApi, registry: GuardsRegistry): void {
  const { registerShellGuard, subscribeLocationChanges } = navigation
  useInsertionEffect(() => {
    if (registerShellGuard) return registerShellGuard(({ from, to }) => registry.shellSyncRedirect(from, to))
    return subscribeLocationChanges(({ source, from, to }) => {
      if (source !== 'shell') return
      void registry
        .canNavigate(GUARD_MODE.ROUTER_SYNC, from, to)
        .catch((error: unknown) => logger.error('Router sync guards failed:', error))
    })
  }, [registerShellGuard, subscribeLocationChanges, registry])
}
