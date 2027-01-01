import { Route } from '@angular/router'
import {
  provideGuardWrapperDoubles,
  runCanActivate,
  runCanActivateChild,
  runCanDeactivate,
  snapshots,
} from './wrap-guards.utils.test-helpers'
import { wrapGuards } from './wrap-guards.utils'

describe('wrapGuards replacement and delegation', () => {
  let doubles: ReturnType<typeof provideGuardWrapperDoubles>

  beforeEach(() => {
    doubles = provideGuardWrapperDoubles()
  })

  it('given two canActivate guards, when the route is wrapped, then one guard replaces them', () => {
    const route: Route = { canActivate: [vi.fn(), vi.fn()] }

    wrapGuards(route)

    expect(route.canActivate).toHaveLength(1)
  })

  it('given two canActivate guards, when the wrapper runs, then both guards are delegated', () => {
    const [first, second] = [vi.fn(), vi.fn()]
    const route: Route = { canActivate: [first, second] }
    wrapGuards(route)

    runCanActivate(route)

    const { route: snapshot, state } = snapshots()
    expect(doubles.canActivate).toHaveBeenCalledWith(snapshot, state, [first, second])
  })

  it('given a canDeactivate guard, when the wrapper runs, then component, snapshots and guard are delegated', () => {
    const guard = vi.fn()
    const component = {}
    const route: Route = { canDeactivate: [guard] }
    wrapGuards(route)

    runCanDeactivate(route, component)

    const { route: snapshot, state } = snapshots()
    expect(doubles.canDeactivate).toHaveBeenCalledWith(component, snapshot, state, state, [guard])
  })

  it('given a canActivateChild guard, when the wrapper runs, then the guard is delegated as an activation', () => {
    const guard = vi.fn()
    const route: Route = { canActivateChild: [guard] }
    wrapGuards(route)

    runCanActivateChild(route)

    const { route: snapshot, state } = snapshots()
    expect(doubles.canActivate).toHaveBeenCalledWith(snapshot, state, [guard])
  })

  it('given a route without guards, when wrapped, then each kind of guard holds one wrapper', () => {
    const route: Route = {}

    wrapGuards(route)

    expect(route).toMatchObject({
      canActivate: [expect.any(Function)],
      canDeactivate: [expect.any(Function)],
      canActivateChild: [expect.any(Function)],
    })
  })

  it('given a route without guards, when the activation wrappers run, then they delegate empty lists', () => {
    const route: Route = {}
    wrapGuards(route)

    runCanActivate(route)
    runCanActivateChild(route)

    const { route: snapshot, state } = snapshots()
    expect(doubles.canActivate.mock.calls).toEqual([
      [snapshot, state, []],
      [snapshot, state, []],
    ])
  })

  it('given a route without guards, when the deactivation wrapper runs, then it delegates an empty list', () => {
    const component = {}
    const route: Route = {}
    wrapGuards(route)

    runCanDeactivate(route, component)

    const { route: snapshot, state } = snapshots()
    expect(doubles.canDeactivate).toHaveBeenCalledWith(component, snapshot, state, state, [])
  })
})
