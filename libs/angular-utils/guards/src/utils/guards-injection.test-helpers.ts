import { Injectable } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { provideRouter, Router, Routes } from '@angular/router'
import { provideGuardsGathererMock } from '@onecx/angular-utils/mocks'
import { throwError } from 'rxjs'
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

export const failure = new Error('guard failed')

@Injectable({ providedIn: 'root' })
class ThrowingClassGuard {
  canActivate(): boolean {
    throw failure
  }

  canDeactivate(): boolean {
    throw failure
  }
}

class UnprovidedClassGuard {
  canActivate(): boolean {
    return true
  }

  canDeactivate(): boolean {
    return true
  }
}

@Injectable({ providedIn: 'root' })
class BrokenClassGuard extends UnprovidedClassGuard {
  constructor() {
    super()
    throw failure
  }
}

/** Guards of every kind which fail, for `canActivate` and `canDeactivate`. */
export const FAILING_GUARDS: Array<[string, unknown]> = [
  [
    'throws',
    () => {
      throw failure
    },
  ],
  ['rejects', () => Promise.reject(failure)],
  ['returns a failing observable', () => throwError(() => failure)],
  ['is a class which throws', ThrowingClassGuard],
  ['is a class which is not provided', UnprovidedClassGuard],
  ['is a class whose constructor throws', BrokenClassGuard],
]

/**
 * A functional guard written as a method, so that its source starts with `class` without being a class.
 * Its body also contains the word `class` followed by a space.
 */
export const METHOD_GUARDS = {
  classRoute(): boolean {
    return 'first class '.startsWith('second')
  },
}
