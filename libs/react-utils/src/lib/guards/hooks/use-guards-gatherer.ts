import { useContext, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router'
import { GuardsRegistryContext } from '../connector/guards-registry'
import { GuardsGatherer } from '../services/guards-gatherer'
import { createLogger } from '../utils/logger.utils'

const logger = createLogger('useGuardsGatherer')

export interface UseGuardsGathererOptions {
  /**
   * Whether to auto-activate the gatherer on mount and deactivate on unmount.
   * Defaults to true.
   */
  activate?: boolean
}

/**
 * Create a GuardsGatherer tied to the current router navigate function.
 *
 * Inside a `GuardsConnector` (every app built with `withApp` / `withRemote`) the gatherer is not activated:
 * the connector already answers other apps' guard checks, and a second answer would come from a fake navigation
 * that writes history and from `useMatches()` based guards that cannot run under `SyncedRouterProvider`.
 * Use `useCanDeactivate` / `useCanActivate` there instead.
 * @param options - hook options controlling activation.
 * @returns GuardsGatherer instance.
 */
export function useGuardsGatherer(options: UseGuardsGathererOptions = {}): GuardsGatherer {
  const { activate = true } = options
  const navigate = useNavigate()
  const insideGuardsConnector = useContext(GuardsRegistryContext) !== undefined

  const gatherer = useMemo(() => new GuardsGatherer(navigate), [navigate])

  useEffect(() => {
    if (!activate) {
      return
    }
    if (insideGuardsConnector) {
      logger.warn(
        'Not activated inside a GuardsConnector, which already answers guard checks. Use useCanDeactivate / useCanActivate instead.'
      )
      return
    }

    gatherer.activate()
    return () => gatherer.deactivate()
  }, [activate, gatherer, insideGuardsConnector])

  return gatherer
}
