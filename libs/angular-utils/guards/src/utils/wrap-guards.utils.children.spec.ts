import { Route } from '@angular/router'
import { provideGuardWrapperDoubles, runCanActivate, snapshots } from './wrap-guards.utils.test-helpers'
import { wrapGuards } from './wrap-guards.utils'

function createNestedRoutes() {
  const guard = vi.fn()
  const grandChild: Route = { path: 'grand-child', canActivate: [guard] }
  const child: Route = { path: 'child', children: [grandChild] }
  const sibling: Route = { path: 'sibling', children: [] }
  const parent: Route = { path: 'parent', runGuardsAndResolvers: 'paramsChange', children: [child, sibling] }
  return { guard, parent, child, sibling, grandChild }
}

const wrapped = {
  runGuardsAndResolvers: 'always',
  canActivate: [expect.any(Function)],
  canDeactivate: [expect.any(Function)],
  canActivateChild: [expect.any(Function)],
}

describe('wrapGuards child routes', () => {
  let doubles: ReturnType<typeof provideGuardWrapperDoubles>

  beforeEach(() => {
    doubles = provideGuardWrapperDoubles()
  })

  it('given nested routes, when the parent is wrapped, then every route always runs wrapped guards', () => {
    const { parent, child, sibling, grandChild } = createNestedRoutes()

    wrapGuards(parent)

    expect([parent, child, sibling, grandChild]).toEqual([
      expect.objectContaining(wrapped),
      expect.objectContaining(wrapped),
      expect.objectContaining(wrapped),
      expect.objectContaining(wrapped),
    ])
  })

  it('given a guarded grandchild, when its wrapper runs, then its own guard is delegated', () => {
    const { guard, parent, grandChild } = createNestedRoutes()
    wrapGuards(parent)

    runCanActivate(grandChild)

    const { route, state } = snapshots()
    expect(doubles.canActivate).toHaveBeenCalledWith(route, state, [guard])
  })
})
