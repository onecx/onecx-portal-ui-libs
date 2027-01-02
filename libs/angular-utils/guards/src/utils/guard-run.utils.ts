import { EnvironmentInjector, inject, Injector } from '@angular/core'
import { GuardResult } from '@angular/router'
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

/**
 * Runs a guard and counts a synchronous throw or a rejection as `false`.
 * The guard is called synchronously, so that it keeps its injection context.
 */
export function denyOnFailure(
  run: () => Promise<GuardResult>,
  logger: ReturnType<typeof createLogger>,
  method: 'canActivate' | 'canDeactivate'
): Promise<GuardResult> {
  const deny = (error: unknown) => {
    logger.error(`${method} guard failed, denying the navigation:`, error)
    return false
  }
  try {
    return run().catch(deny)
  } catch (error) {
    return Promise.resolve(deny(error))
  }
}

/** Whether the guard is a class. Calling it as a functional guard would throw. */
export function isClass(guard: object): boolean {
  return Function.prototype.toString.call(guard).startsWith('class')
}

/** The run of a guard class which does not implement its guard method: it allows the navigation. */
export function allowUnimplemented(
  guard: object,
  loggerName: string,
  method: 'canActivate' | 'canDeactivate'
): () => Promise<GuardResult> {
  return () => {
    createLogger(loggerName).warn(`Guard does not implement ${method}:`, guard)
    return Promise.resolve(true)
  }
}
