import { inject, Injectable } from '@angular/core'
import { CanActivate, CanActivateFn } from '@angular/router'
import { of, throwError } from 'rxjs'
import { GUARD_MODE } from '../model/guard-navigation.model'
import { FakeAuth, navigateInMode, setupWrappedRouter } from './guards-injection.test-helpers'

const failure = new Error('guard failed')

const failingGuards: Array<[string, CanActivateFn]> = [
  [
    'throws',
    () => {
      throw failure
    },
  ],
  ['rejects', () => Promise.reject(failure)],
  ['returns a failing observable', () => throwError(() => failure)],
]

@Injectable({ providedIn: 'root' })
class ThrowingClassGuard implements CanActivate {
  canActivate(): boolean {
    throw failure
  }
}

class NoCanActivateGuard {}

const DENYING_MODES = [GUARD_MODE.NAVIGATION_REQUESTED, GUARD_MODE.INITIAL_ROUTER_SYNC, GUARD_MODE.GUARD_CHECK]

const protectedRoute = (...canActivate: unknown[]) => ({
  path: 'protected',
  providers: [FakeAuth],
  canActivate: canActivate as CanActivateFn[],
  children: [],
})

describe.each(failingGuards)('wrapped canActivate guard that %s', (_, failingGuard) => {
  it.each(DENYING_MODES)('given mode %s, when navigating, then the navigation is denied', async (mode) => {
    const router = setupWrappedRouter([protectedRoute(() => of(true), failingGuard)])

    await expect(navigateInMode(router, '/protected', mode)).resolves.toBe(false)
  })

  it('given mode routerSync, when navigating, then the agreed navigation still happens', async () => {
    const router = setupWrappedRouter([protectedRoute(failingGuard)])

    await expect(navigateInMode(router, '/protected', GUARD_MODE.ROUTER_SYNC)).resolves.toBe(true)
  })
})

describe('wrapped class based canActivate guards', () => {
  it('given a class guard that throws, when navigating, then the navigation is denied', async () => {
    const router = setupWrappedRouter([protectedRoute(ThrowingClassGuard)])

    await expect(router.navigateByUrl('/protected')).resolves.toBe(false)
  })

  it('given a class without canActivate, when navigating, then the navigation is allowed', async () => {
    const router = setupWrappedRouter([protectedRoute(NoCanActivateGuard)])

    await expect(router.navigateByUrl('/protected')).resolves.toBe(true)
  })

  it('given a guard injecting a route provider, when it allows, then the navigation succeeds', async () => {
    const injectingGuard: CanActivateFn = () => Promise.resolve(!inject(FakeAuth).isLoggedIn())
    const router = setupWrappedRouter([protectedRoute(injectingGuard)])

    await expect(router.navigateByUrl('/protected')).resolves.toBe(true)
  })
})
