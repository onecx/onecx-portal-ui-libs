import { inject, Injectable } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { ActivatedRouteSnapshot, CanDeactivate, CanDeactivateFn, RouterStateSnapshot } from '@angular/router'
import { GUARD_MODE } from '../model/guard-navigation.model'
import { DeactivateGuardsWrapper } from './deactivate-guards-wrapper.utils'
import { FakeAuth, navigateToProtectedRoute, useGuardMode } from './guards-injection.test-helpers'

@Injectable({ providedIn: 'root' })
class InjectingClassGuard implements CanDeactivate<object> {
  canDeactivate() {
    return inject(FakeAuth).isLoggedIn()
  }
}

const injectingGuard: CanDeactivateFn<object> = () => inject(FakeAuth).isLoggedIn()

describe('DeactivateGuardsWrapper with guards using inject()', () => {
  let route: ActivatedRouteSnapshot
  let state: RouterStateSnapshot

  beforeEach(async () => {
    ;({ route, state } = await navigateToProtectedRoute())
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it.each([GUARD_MODE.NAVIGATION_REQUESTED, GUARD_MODE.INITIAL_ROUTER_SYNC, GUARD_MODE.GUARD_CHECK])(
    'given mode %s, when the injected service denies, then the deactivation is denied',
    async (mode) => {
      useGuardMode(mode)

      const result = await TestBed.inject(DeactivateGuardsWrapper).canDeactivate({}, route, state, state, [
        injectingGuard,
      ])

      expect(result).toBe(false)
    }
  )

  it('given mode NAVIGATION_REQUESTED, when the injected service allows, then the deactivation is allowed', async () => {
    useGuardMode(GUARD_MODE.NAVIGATION_REQUESTED)
    TestBed.inject(FakeAuth).loggedIn = true

    const result = await TestBed.inject(DeactivateGuardsWrapper).canDeactivate({}, route, state, state, [
      injectingGuard,
    ])

    expect(result).toBe(true)
  })

  it('given a class guard injecting in canDeactivate, when the service denies, then the deactivation is denied', async () => {
    useGuardMode(GUARD_MODE.NAVIGATION_REQUESTED)

    const result = await TestBed.inject(DeactivateGuardsWrapper).canDeactivate({}, route, state, state, [
      InjectingClassGuard,
    ])

    expect(result).toBe(false)
  })
})
