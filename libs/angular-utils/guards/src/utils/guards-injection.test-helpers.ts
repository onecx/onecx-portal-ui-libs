import { Injectable } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { provideRouter, Router } from '@angular/router'
import { provideGuardsGathererMock } from '@onecx/angular-utils/mocks'
import { GUARD_MODE } from '../model/guard-navigation.model'
import { GuardsNavigationStateController } from '../services/guards-navigation-controller.service'

@Injectable()
export class FakeAuth {
  loggedIn = false

  isLoggedIn(): boolean {
    return this.loggedIn
  }
}

/** Navigates to a real route and returns its snapshots, as the router would hand them to a guard. */
export async function navigateToProtectedRoute() {
  TestBed.configureTestingModule({
    providers: [provideRouter([{ path: 'protected', children: [] }]), provideGuardsGathererMock(), FakeAuth],
  })
  const router = TestBed.inject(Router)
  await router.navigateByUrl('/protected')
  const state = router.routerState.snapshot
  return { state, route: state.root.children[0] }
}

/** Puts the wrappers into the given mode, with all other apps already agreeing to the navigation. */
export function useGuardMode(mode: GUARD_MODE): void {
  const controller = TestBed.inject(GuardsNavigationStateController)
  vi.spyOn(controller, 'getMode').mockReturnValue(mode)
  vi.spyOn(controller, 'getGuardCheckPromise').mockReturnValue(Promise.resolve(true))
}
