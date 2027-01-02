import { inject } from '@angular/core'
import { CanDeactivateFn, Router } from '@angular/router'
import { of } from 'rxjs'
import { GUARD_MODE } from '../model/guard-navigation.model'
import {
  FakeAuth,
  navigateInMode,
  setupWrappedRouter,
  FAILING_GUARDS,
  METHOD_GUARDS,
} from './guards-injection.test-helpers'

class NoCanDeactivateGuard {}

const DENYING_MODES = [GUARD_MODE.NAVIGATION_REQUESTED, GUARD_MODE.INITIAL_ROUTER_SYNC, GUARD_MODE.GUARD_CHECK]

async function enterGuardedRoute(...canDeactivate: unknown[]): Promise<Router> {
  const guards = canDeactivate as CanDeactivateFn<object>[]
  const providers = [FakeAuth]
  const router = setupWrappedRouter([{ path: 'protected', providers, canDeactivate: guards, children: [] }])
  await router.navigateByUrl('/protected')
  return router
}

describe.each(FAILING_GUARDS)('wrapped canDeactivate guard that %s', (_, failingGuard) => {
  it.each(DENYING_MODES)('given mode %s, when navigating away, then the navigation is denied', async (mode) => {
    const router = await enterGuardedRoute(() => of(true), failingGuard)

    await expect(navigateInMode(router, '/other', mode)).resolves.toBe(false)
  })

  it('given mode routerSync, when navigating away, then the agreed navigation still happens', async () => {
    const router = await enterGuardedRoute(failingGuard)

    await expect(navigateInMode(router, '/other', GUARD_MODE.ROUTER_SYNC)).resolves.toBe(true)
  })
})

describe('wrapped class based canDeactivate guards', () => {
  it('given a functional guard named like a class, when it denies, then the navigation is denied', async () => {
    const router = await enterGuardedRoute(METHOD_GUARDS.classRoute)

    await expect(router.navigateByUrl('/other')).resolves.toBe(false)
  })

  it('given a class without canDeactivate, when navigating away, then the navigation is allowed', async () => {
    const router = await enterGuardedRoute(NoCanDeactivateGuard)

    await expect(router.navigateByUrl('/other')).resolves.toBe(true)
  })

  it('given a guard injecting a route provider, when it allows, then the navigation succeeds', async () => {
    const injectingGuard: CanDeactivateFn<object> = () => Promise.resolve(!inject(FakeAuth).isLoggedIn())
    const router = await enterGuardedRoute(injectingGuard)

    await expect(router.navigateByUrl('/other')).resolves.toBe(true)
  })
})
