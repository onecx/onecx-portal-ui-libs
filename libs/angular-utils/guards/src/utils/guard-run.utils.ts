import { EnvironmentInjector, inject, Injector } from '@angular/core'
import { GuardCheckPromise } from '../model/guard-navigation.model'
import { createLogger } from './logger.utils'

/**
 * The environment injector of the caller's injection context, which the router sets to the one of the guarded route.
 * It has to be read before any asynchronous step. Without an injection context the fallback is returned.
 */
export function callerInjector(fallback: Injector): Injector {
  try {
    return inject(EnvironmentInjector)
  } catch {
    return fallback
  }
}

/** The pending guard check of the other applications. Without one the navigation is allowed. */
export function guardCheckOrAllow(
  guardCheck: GuardCheckPromise | undefined,
  logger: ReturnType<typeof createLogger>
): GuardCheckPromise {
  if (guardCheck) {
    return guardCheck
  }

  logger.warn('No guard check promise found in guards navigation state, returning true.')
  return Promise.resolve(true)
}
