import { TestBed } from '@angular/core/testing'
import { provideRouter, Router, Routes } from '@angular/router'
import { provideGuardsGathererMock } from '@onecx/angular-utils/mocks'
import {
  GUARD_CHECK,
  GUARD_MODE,
  GuardsNavigationState,
  IS_INITIAL_ROUTER_SYNC,
  IS_ROUTER_SYNC,
} from '../model/guard-navigation.model'
import { wrapGuards } from './wrap-guards.utils'

export class FakeAuth {
  loggedIn = false

  isLoggedIn(): boolean {
    return this.loggedIn
  }
}

/** The navigation state that puts a navigation into each mode. */
export const NAVIGATION_STATES: Record<GUARD_MODE, GuardsNavigationState> = {
  [GUARD_MODE.NAVIGATION_REQUESTED]: {},
  [GUARD_MODE.INITIAL_ROUTER_SYNC]: { [IS_INITIAL_ROUTER_SYNC]: true, [IS_ROUTER_SYNC]: true },
  [GUARD_MODE.ROUTER_SYNC]: { [IS_ROUTER_SYNC]: true },
  [GUARD_MODE.GUARD_CHECK]: { [GUARD_CHECK]: true },
}

/** Sets up the real router with the guards of the routes wrapped, as the webcomponent connector does. */
export function setupWrappedRouter(routes: Routes): Router {
  routes.forEach((route) => wrapGuards(route))
  TestBed.configureTestingModule({
    providers: [provideRouter([...routes, { path: '**', children: [] }]), provideGuardsGathererMock()],
  })
  return TestBed.inject(Router)
}

export function navigateInMode(router: Router, url: string, mode: GUARD_MODE): Promise<boolean> {
  return router.navigateByUrl(url, { state: { ...NAVIGATION_STATES[mode] } })
}
