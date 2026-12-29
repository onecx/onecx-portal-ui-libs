import { matchPath, type Params } from 'react-router'
import { createLogger } from '../utils/logger.utils'
import { guardFailure } from './guard-results'

const logger = createLogger('GuardsRegistry')

export function resolveActivationParams(
  getPaths: () => string[],
  pathname: string
): Params | undefined | typeof guardFailure {
  try {
    for (const path of getPaths()) {
      const match = matchPath({ path, end: true }, pathname)
      if (match) return match.params
    }
    return undefined
  } catch (error) {
    logger.warn('Could not resolve canActivate paths, denying:', error)
    return guardFailure
  }
}
