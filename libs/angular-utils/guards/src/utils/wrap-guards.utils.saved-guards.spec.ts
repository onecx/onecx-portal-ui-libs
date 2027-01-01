import { CanActivateFn, Route } from '@angular/router'
import {
  provideGuardWrapperDoubles,
  runCanActivate,
  runCanActivateChild,
  runCanDeactivate,
  snapshots,
} from './wrap-guards.utils.test-helpers'
import { wrapGuards } from './wrap-guards.utils'

function createGuardedRoute(guard: () => boolean): Route {
  return { canActivate: [guard], canDeactivate: [guard], canActivateChild: [guard] }
}

function addToEveryList(route: Route, guard: () => boolean): void {
  route.canActivate?.push(guard)
  route.canDeactivate?.push(guard)
  route.canActivateChild?.push(guard)
}

function runEveryWrapper(route: Route): void {
  runCanActivate(route)
  runCanDeactivate(route, {})
  runCanActivateChild(route)
}

describe('wrapGuards saved guards', () => {
  let doubles: ReturnType<typeof provideGuardWrapperDoubles>

  function delegatedLists() {
    const activations = doubles.canActivate.mock.calls.map((call: unknown[]) => call[2])
    const deactivations = doubles.canDeactivate.mock.calls.map((call: unknown[]) => call[4])
    return [...activations, ...deactivations]
  }

  beforeEach(() => {
    doubles = provideGuardWrapperDoubles()
  })

  it('given a wrapped route, when wrapped again, then the existing wrappers are kept', () => {
    const route = createGuardedRoute(vi.fn())
    wrapGuards(route)
    const wrappers = [route.canActivate?.[0], route.canDeactivate?.[0], route.canActivateChild?.[0]]

    wrapGuards(route)

    expect([route.canActivate, route.canDeactivate, route.canActivateChild].flat()).toStrictEqual(wrappers)
  })

  it('given a wrapped route, when wrapped again, then the original guard is delegated once by each wrapper', () => {
    const guard = vi.fn()
    const route = createGuardedRoute(guard)
    wrapGuards(route)
    wrapGuards(route)

    runEveryWrapper(route)

    expect(delegatedLists()).toEqual([[guard], [guard], [guard]])
  })

  it('given a guard added to a wrapped route, when wrapped again, then each wrapper delegates old and new guard', () => {
    const [original, added] = [vi.fn(), vi.fn()]
    const route = createGuardedRoute(original)
    wrapGuards(route)
    addToEveryList(route, added)

    wrapGuards(route)
    runEveryWrapper(route)

    expect(delegatedLists()).toEqual([
      [original, added],
      [original, added],
      [original, added],
    ])
  })

  it('given a guard added to a wrapped route, when wrapped again, then one wrapper of each kind replaces it', () => {
    const route = createGuardedRoute(vi.fn())
    wrapGuards(route)
    addToEveryList(route, vi.fn())

    wrapGuards(route)

    expect([route.canActivate?.length, route.canDeactivate?.length, route.canActivateChild?.length]).toEqual([1, 1, 1])
  })

  it('given a saved guard added again, when wrapped again, then it is delegated once', () => {
    const guard = vi.fn()
    const route = createGuardedRoute(guard)
    wrapGuards(route)
    addToEveryList(route, guard)

    wrapGuards(route)
    runEveryWrapper(route)

    expect(delegatedLists()).toEqual([[guard], [guard], [guard]])
  })

  it('given deprecated string guards next to function guards, when wrapped, then only functions are delegated', () => {
    const guard = vi.fn()
    const route: Route = {
      canActivate: ['legacy', guard],
      canDeactivate: ['legacy', guard],
      canActivateChild: ['legacy', guard],
    }
    wrapGuards(route)

    runEveryWrapper(route)

    expect(delegatedLists()).toEqual([[guard], [guard], [guard]])
  })

  it('given a single empty guard slot, when wrapped, then it is dropped from the delegated list', () => {
    const route: Route = { canActivate: new Array<CanActivateFn>(1) }
    wrapGuards(route)

    runCanActivate(route)

    const { route: snapshot, state } = snapshots()
    expect(doubles.canActivate).toHaveBeenCalledWith(snapshot, state, [])
  })
})
