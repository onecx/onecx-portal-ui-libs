import { createLogger } from '../utils/logger.utils'
import type { SyncedNavigationGuard, SyncedNavigationRequest } from './syncedNavigation'

const logger = createLogger('RouterSync')

/** A failing guard denies navigation. */
export async function runNavigationGuard(guard: SyncedNavigationGuard, request: SyncedNavigationRequest) {
  try {
    const result = await guard(request)
    if (typeof result === 'boolean') return result
    if (result && typeof result.redirectTo === 'string') return result
    return false
  } catch (error) {
    logger.warn('navigation guard failed, the navigation is denied:', error)
    return false
  }
}
