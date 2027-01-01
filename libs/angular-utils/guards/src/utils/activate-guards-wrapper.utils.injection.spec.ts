import { inject, Injectable } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { ActivatedRouteSnapshot, CanActivate, CanActivateFn, Router, RouterStateSnapshot } from '@angular/router'
import { GUARD_MODE } from '../model/guard-navigation.model'
import { ActivateGuardsWrapper } from './activate-guards-wrapper.utils'
import { FakeAuth, navigateToProtectedRoute, useGuardMode } from './guards-injection.test-helpers'

@Injectable({ providedIn: 'root' })
class InjectingClassGuard implements CanActivate {
  canActivate() {
    return inject(FakeAuth).isLoggedIn()
  }
}

const injectingGuard: CanActivateFn = () => inject(FakeAuth).isLoggedIn()

describe('ActivateGuardsWrapper with guards using inject()', () => {
  let route: ActivatedRouteSnapshot
  let state: RouterStateSnapshot

  beforeEach(async () => {
    ;({ route, state } = await navigateToProtectedRoute())
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it.each([GUARD_MODE.NAVIGATION_REQUESTED, GUARD_MODE.INITIAL_ROUTER_SYNC, GUARD_MODE.GUARD_CHECK])(
    'given mode %s, when the injected service denies, then the activation is denied',
    async (mode) => {
      useGuardMode(mode)

      const result = await TestBed.inject(ActivateGuardsWrapper).canActivate(route, state, [injectingGuard])

      expect(result).toBe(false)
    }
  )

  it.each([GUARD_MODE.NAVIGATION_REQUESTED, GUARD_MODE.INITIAL_ROUTER_SYNC, GUARD_MODE.GUARD_CHECK])(
    'given mode %s, when the injected service allows, then the activation is allowed',
    async (mode) => {
      useGuardMode(mode)
      TestBed.inject(FakeAuth).loggedIn = true

      const result = await TestBed.inject(ActivateGuardsWrapper).canActivate(route, state, [injectingGuard])

      expect(result).toBe(true)
    }
  )

  it('given mode ROUTER_SYNC, when a guard redirects using an injected service, then the redirect is returned', async () => {
    useGuardMode(GUARD_MODE.ROUTER_SYNC)
    const redirectingGuard: CanActivateFn = () => inject(Router).parseUrl('/login')

    const result = await TestBed.inject(ActivateGuardsWrapper).canActivate(route, state, [redirectingGuard])

    expect(result).toEqual(TestBed.inject(Router).parseUrl('/login'))
  })

  it('given a class guard injecting in canActivate, when the service denies, then the activation is denied', async () => {
    useGuardMode(GUARD_MODE.NAVIGATION_REQUESTED)

    const result = await TestBed.inject(ActivateGuardsWrapper).canActivate(route, state, [InjectingClassGuard])

    expect(result).toBe(false)
  })
})
