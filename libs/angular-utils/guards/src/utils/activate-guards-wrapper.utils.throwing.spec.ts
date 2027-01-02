import { inject } from '@angular/core'
import { CanActivateFn, Router } from '@angular/router'
import { of } from 'rxjs'
import { GUARD_MODE } from '../model/guard-navigation.model'
import {
  FakeAuth,
  navigateInMode,
  setupWrappedRouter,
  FAILING_GUARDS,
  METHOD_GUARDS,
  failure,
} from './guards-injection.test-helpers'

class NoCanActivateGuard {}

const DENYING_MODES = [GUARD_MODE.NAVIGATION_REQUESTED, GUARD_MODE.INITIAL_ROUTER_SYNC, GUARD_MODE.GUARD_CHECK]

const protectedRoute = (...canActivate: unknown[]) => ({
  path: 'protected',
  providers: [FakeAuth],
  canActivate: canActivate as CanActivateFn[],
  children: [],
})

describe.each(FAILING_GUARDS)('wrapped canActivate guard that %s', (_, failingGuard) => {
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
  it('given a functional guard named like a class, when it denies, then the navigation is denied', async () => {
    const router = setupWrappedRouter([protectedRoute(METHOD_GUARDS.classRoute)])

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

const childRoute = (guard: unknown) => ({
  path: 'protected',
  canActivateChild: [guard as CanActivateFn],
  children: [{ path: '', children: [] }],
})

describe.each(FAILING_GUARDS)('wrapped canActivateChild guard that %s', (_, failingGuard) => {
  it.each(DENYING_MODES)('given mode %s, when navigating, then the navigation is denied', async (mode) => {
    const router = setupWrappedRouter([childRoute(failingGuard)])

    await expect(navigateInMode(router, '/protected', mode)).resolves.toBe(false)
  })
})

describe('failing canActivate guard next to a redirecting one', () => {
  const redirectingGuard: CanActivateFn = () => inject(Router).parseUrl('/login')
  const failingGuard: CanActivateFn = () => Promise.reject(failure)

  it.each([GUARD_MODE.NAVIGATION_REQUESTED, GUARD_MODE.INITIAL_ROUTER_SYNC, GUARD_MODE.ROUTER_SYNC])(
    'given mode %s, when navigating, then the redirect wins',
    async (mode) => {
      const router = setupWrappedRouter([protectedRoute(failingGuard, redirectingGuard)])

      await navigateInMode(router, '/protected', mode)

      expect(router.url).toBe('/login')
    }
  )
})
