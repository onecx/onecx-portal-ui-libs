import type { RefObject } from 'react'
import { createPath, type Location } from 'react-router'
import { EventsTopic } from '@onecx/integration-interface'
import type { SyncedGuardResult, SyncedNavigationApi } from '@onecx/react-webcomponents'
import { createLogger } from '../utils/logger.utils'
import type { GuardsRegistry } from './guards-registry'

export const gateLogger = createLogger('GuardsConnector')

export interface Check {
  route: string
  revision: number
  verdict: Promise<SyncedGuardResult>
  reverted: boolean
  redirect?: Promise<'applied' | 'denied'>
}

export interface GateState {
  route: string
  path: string
  revision: number
  finished: boolean
  traversalPending: boolean
  check?: Check
  redirects: Set<string>
  attempt?: { source: string; destination: string; outcome: Promise<'applied' | 'denied'> }
  failedShellTarget?: string
}

export interface GateCheckOptions {
  entrypoint: SyncedNavigationApi['entrypoint']
  registry: GuardsRegistry
  location: Location
  revision: number
  state: RefObject<GateState>
  approve: (value: { route: string; revision: number }) => void
  redirect: SyncedNavigationApi['replaceWithResult']
  appBasePath: string | undefined
}

export interface SettleOptions {
  state: RefObject<GateState>
  activeCheck: Check
  allowed: SyncedGuardResult
  approve: GateCheckOptions['approve']
  redirect: GateCheckOptions['redirect']
  appBasePath: string | undefined
  url: string
  isActive: () => boolean
}

export function routeId(location: Location): string {
  return JSON.stringify([location.key, createPath(location)])
}

export async function publishRevertNavigation(): Promise<void> {
  const topic = new EventsTopic()
  try {
    await topic.publish({ type: 'revertNavigation' })
  } catch (error) {
    gateLogger.error('Could not publish revertNavigation:', error)
  } finally {
    topic.destroy()
  }
}
