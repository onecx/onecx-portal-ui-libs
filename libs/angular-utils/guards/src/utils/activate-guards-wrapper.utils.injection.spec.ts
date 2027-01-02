import { inject, Injectable } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { CanActivate, CanActivateFn, Route, Router } from '@angular/router'
import { GUARD_MODE } from '../model/guard-navigation.model'
import { ActivateGuardsWrapper } from './activate-guards-wrapper.utils'
import { FakeAuth, navigateInMode, setupWrappedRouter } from './guards-injection.test-helpers'

@Injectable({ providedIn: 'root' })
class InjectingClassGuard implements CanActivate {
  canActivate() {
    return inject(FakeAuth).isLoggedIn()
  }
}

const injectingGuard: CanActivateFn = () => inject(FakeAuth).isLoggedIn()
const redirectingGuard: CanActivateFn = () => {
  inject(FakeAuth)
  return inject(Router).parseUrl('/login')
}

const DENYING_MODES = [GUARD_MODE.NAVIGATION_REQUESTED, GUARD_MODE.INITIAL_ROUTER_SYNC, GUARD_MODE.GUARD_CHECK]

type RouteFactory = (guard: CanActivateFn | typeof InjectingClassGuard, auth: FakeAuth) => Route

const ownRoute: RouteFactory = (guard, auth) => ({
  path: 'protected',
  providers: [{ provide: FakeAuth, useValue: auth }],
  canActivate: [guard],
  children: [],
})

const parentRoute: RouteFactory = (guard, auth) => ({
  path: 'protected',
  providers: [{ provide: FakeAuth, useValue: auth }],
  canActivateChild: [guard],
  children: [{ path: '', children: [] }],
})

describe.each([
  ['canActivate', ownRoute],
  ['canActivateChild', parentRoute],
])('wrapped %s guards injecting a route provider', (_, createRoute) => {
  let auth: FakeAuth

  beforeEach(() => {
    auth = new FakeAuth()
  })

  it.each(DENYING_MODES)('given mode %s, when the service denies, then the navigation is denied', async (mode) => {
    const router = setupWrappedRouter([createRoute(injectingGuard, auth)])

    await expect(navigateInMode(router, '/protected', mode)).resolves.toBe(false)
  })

  it.each(DENYING_MODES)('given mode %s, when the service allows, then the navigation succeeds', async (mode) => {
    const router = setupWrappedRouter([createRoute(injectingGuard, auth)])
    auth.loggedIn = true

    await expect(navigateInMode(router, '/protected', mode)).resolves.toBe(true)
  })

  it('given mode routerSync, when the guard redirects, then the redirect is followed', async () => {
    const router = setupWrappedRouter([createRoute(redirectingGuard, auth)])

    await navigateInMode(router, '/protected', GUARD_MODE.ROUTER_SYNC)

    expect(router.url).toBe('/login')
  })

  it.each(DENYING_MODES)('given mode %s, when a class guard is denied, then the navigation is denied', async (mode) => {
    const router = setupWrappedRouter([createRoute(InjectingClassGuard, auth)])

    await expect(navigateInMode(router, '/protected', mode)).resolves.toBe(false)
  })
})

describe('ActivateGuardsWrapper called outside an injection context', () => {
  it('given a guard injecting an application service, when it denies, then the activation is denied', async () => {
    TestBed.configureTestingModule({ providers: [FakeAuth] })
    const router = setupWrappedRouter([])
    await router.navigateByUrl('/protected')
    const state = router.routerState.snapshot

    const result = await TestBed.inject(ActivateGuardsWrapper).canActivate(state.root.children[0], state, [
      injectingGuard,
    ])

    expect(result).toBe(false)
  })
})
