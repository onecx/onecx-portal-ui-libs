import { inject, Injectable } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { CanDeactivate, CanDeactivateFn, Route, Router } from '@angular/router'
import { GUARD_MODE } from '../model/guard-navigation.model'
import { DeactivateGuardsWrapper } from './deactivate-guards-wrapper.utils'
import { FakeAuth, navigateInMode, setupWrappedRouter } from './guards-injection.test-helpers'

@Injectable({ providedIn: 'root' })
class InjectingClassGuard implements CanDeactivate<object> {
  canDeactivate() {
    return inject(FakeAuth).isLoggedIn()
  }
}

const injectingGuard: CanDeactivateFn<object> = () => inject(FakeAuth).isLoggedIn()

const DENYING_MODES = [GUARD_MODE.NAVIGATION_REQUESTED, GUARD_MODE.INITIAL_ROUTER_SYNC, GUARD_MODE.GUARD_CHECK]

const guardedRoute = (guard: CanDeactivateFn<object> | typeof InjectingClassGuard, auth: FakeAuth): Route => ({
  path: 'protected',
  providers: [{ provide: FakeAuth, useValue: auth }],
  canDeactivate: [guard],
  children: [],
})

async function enterGuardedRoute(route: Route): Promise<Router> {
  const router = setupWrappedRouter([route])
  await router.navigateByUrl('/protected')
  return router
}

describe.each([
  ['functional', injectingGuard],
  ['class', InjectingClassGuard],
])('wrapped %s canDeactivate guards injecting a route provider', (_, guard) => {
  let auth: FakeAuth

  beforeEach(() => {
    auth = new FakeAuth()
  })

  it.each(DENYING_MODES)('given mode %s, when the service denies, then the navigation is denied', async (mode) => {
    const router = await enterGuardedRoute(guardedRoute(guard, auth))

    await expect(navigateInMode(router, '/other', mode)).resolves.toBe(false)
  })

  it.each(DENYING_MODES)('given mode %s, when the service allows, then the navigation succeeds', async (mode) => {
    const router = await enterGuardedRoute(guardedRoute(guard, auth))
    auth.loggedIn = true

    await expect(navigateInMode(router, '/other', mode)).resolves.toBe(true)
  })

  it('given mode routerSync, when the service denies, then the already agreed navigation succeeds', async () => {
    const router = await enterGuardedRoute(guardedRoute(guard, auth))

    await expect(navigateInMode(router, '/other', GUARD_MODE.ROUTER_SYNC)).resolves.toBe(true)
  })
})

describe('DeactivateGuardsWrapper called outside an injection context', () => {
  it('given a guard injecting an application service, when it denies, then the deactivation is denied', async () => {
    TestBed.configureTestingModule({ providers: [FakeAuth] })
    const router = await enterGuardedRoute({ path: 'protected', children: [] })
    const state = router.routerState.snapshot

    const result = await TestBed.inject(DeactivateGuardsWrapper).canDeactivate(
      {},
      state.root.children[0],
      state,
      state,
      [injectingGuard]
    )

    expect(result).toBe(false)
  })
})
