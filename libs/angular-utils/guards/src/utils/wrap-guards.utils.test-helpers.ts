import { TestBed } from '@angular/core/testing'
import { CanActivateFn, CanDeactivateFn, Route, Router } from '@angular/router'
import { ActivateGuardsWrapper } from './activate-guards-wrapper.utils'
import { DeactivateGuardsWrapper } from './deactivate-guards-wrapper.utils'

/** Replaces both guard wrapper services with test doubles. */
export function provideGuardWrapperDoubles() {
  const doubles = { canActivate: vi.fn(() => true), canDeactivate: vi.fn(() => true) }
  TestBed.configureTestingModule({
    providers: [
      { provide: ActivateGuardsWrapper, useValue: { canActivate: doubles.canActivate } },
      { provide: DeactivateGuardsWrapper, useValue: { canDeactivate: doubles.canDeactivate } },
    ],
  })
  return doubles
}

export function snapshots() {
  const state = TestBed.inject(Router).routerState.snapshot
  return { route: state.root, state }
}

function runEntry(guards: Route['canActivate'], index: number): void {
  const wrapper = guards?.[index] as CanActivateFn
  const { route, state } = snapshots()
  TestBed.runInInjectionContext(() => wrapper(route, state))
}

export function runCanActivate(route: Route): void {
  runEntry(route.canActivate, 0)
}

export function runCanActivateChild(route: Route): void {
  runEntry(route.canActivateChild, 0)
}

export function runCanDeactivate(route: Route, component: object): void {
  const wrapper = route.canDeactivate?.[0] as CanDeactivateFn<object>
  const { route: current, state } = snapshots()
  TestBed.runInInjectionContext(() => wrapper(component, current, state, state))
}
