import { render } from '@testing-library/react'
import type { Location } from 'react-router'
import { GUARD_MODE } from '../model/guard-navigation.model'
import { GuardsRegistry, GuardsRegistryContext } from './guards-registry'
import { useCanDeactivateRoute } from './use-synced-guards'

jest.mock('react-router', () => {
  const { TextDecoder, TextEncoder } = jest.requireActual<typeof import('node:util')>('node:util')
  Object.assign(globalThis, { TextDecoder, TextEncoder })
  return jest.requireActual('react-router')
})

const location = (pathname: string): Location => ({ pathname, search: '', hash: '', state: null, key: pathname })

function GuardedLayout({ guard }: Readonly<{ guard: () => boolean }>) {
  useCanDeactivateRoute('/app/projects/:projectId', guard)
  return null
}

function NestedGuards({
  projectGuard,
  taskGuard,
}: Readonly<{ projectGuard: () => boolean; taskGuard: () => boolean }>) {
  useCanDeactivateRoute('/app/projects/:projectId', projectGuard)
  useCanDeactivateRoute('/app/projects/:projectId/tasks/:taskId', taskGuard)
  return null
}

function renderGuard(guard: () => boolean) {
  const registry = new GuardsRegistry()
  const rendered = render(
    <GuardsRegistryContext.Provider value={registry}>
      <GuardedLayout guard={guard} />
    </GuardsRegistryContext.Provider>
  )
  return { registry, ...rendered }
}

const testGivenAGuardedLayoutWhenNavigatingBetween1 = async () => {
  const guard = jest.fn(() => false)
  const { registry } = renderGuard(guard)

  const result = await registry.canNavigate(
    GUARD_MODE.NAVIGATION_REQUESTED,
    location('/app/projects/42/overview'),
    location('/app/projects/42/settings')
  )

  expect(result).toBe(true)
  expect(guard).not.toHaveBeenCalled()
}

const testGivenAGuardedLayoutWhenLeavingIt2 = async () => {
  const { registry } = renderGuard(() => false)

  const result = await registry.canNavigate(
    GUARD_MODE.NAVIGATION_REQUESTED,
    location('/app/projects/42/overview'),
    location('/app/home')
  )

  expect(result).toBe(false)
}

const testGivenAGuardedRouteWhenItsRoute3 = async () => {
  const { registry } = renderGuard(() => false)

  const result = await registry.canNavigate(
    GUARD_MODE.NAVIGATION_REQUESTED,
    location('/app/projects/42/overview'),
    location('/app/projects/43/overview')
  )

  expect(result).toBe(false)
}

const testGivenNestedGuardedRoutesWhenOnlyThe4 = async () => {
  const projectGuard = jest.fn(() => false)
  const taskGuard = jest.fn(() => false)
  const registry = new GuardsRegistry()
  render(
    <GuardsRegistryContext.Provider value={registry}>
      <NestedGuards projectGuard={projectGuard} taskGuard={taskGuard} />
    </GuardsRegistryContext.Provider>
  )

  const result = await registry.canNavigate(
    GUARD_MODE.NAVIGATION_REQUESTED,
    location('/app/projects/42/tasks/1'),
    location('/app/projects/42/tasks/2')
  )

  expect(result).toBe(false)
  expect(projectGuard).not.toHaveBeenCalled()
  expect(taskGuard).toHaveBeenCalled()
}

const testGivenAnInactiveGuardedRouteWhenNavigating5 = async () => {
  const guard = jest.fn(() => false)
  const { registry } = renderGuard(guard)

  const result = await registry.canNavigate(
    GUARD_MODE.NAVIGATION_REQUESTED,
    location('/app/home'),
    location('/app/other-app')
  )

  expect(result).toBe(true)
  expect(guard).not.toHaveBeenCalled()
}

const testGivenAGuardedLayoutWhenAnotherApp6 = async () => {
  const { registry } = renderGuard(() => false)

  const result = await registry.canNavigate(
    GUARD_MODE.GUARD_CHECK,
    location('/app/projects/42/overview'),
    location('/app/other-app')
  )

  expect(result).toBe(false)
}

const testGivenAGuardedLayoutWhenItsGuard7 = async () => {
  const { registry, unmount } = renderGuard(() => false)
  unmount()

  const result = await registry.canNavigate(
    GUARD_MODE.NAVIGATION_REQUESTED,
    location('/app/projects/42'),
    location('/app/home')
  )

  expect(result).toBe(true)
}

describe('route-bound deactivation of own navigations', () => {
  it(
    'given a guarded layout, when navigating between its children, then navigation is allowed',
    testGivenAGuardedLayoutWhenNavigatingBetween1
  )

  it(
    'given a guarded layout, when leaving it and the guard denies, then navigation is refused',
    testGivenAGuardedLayoutWhenLeavingIt2
  )

  it(
    'given a guarded route, when its route parameter changes, then its deactivation guard runs',
    testGivenAGuardedRouteWhenItsRoute3
  )

  it(
    'given nested guarded routes, when only the child is left, then only its guard runs',
    testGivenNestedGuardedRoutesWhenOnlyThe4
  )
})

describe('route-bound deactivation of inactive and unmounted guards', () => {
  it(
    'given an inactive guarded route, when navigating elsewhere, then its guard does not run',
    testGivenAnInactiveGuardedRouteWhenNavigating5
  )

  it(
    'given a guarded layout, when another app checks a foreign route, then it receives the denial',
    testGivenAGuardedLayoutWhenAnotherApp6
  )

  it(
    'given a guarded layout, when its guard unmounts, then it no longer blocks navigation',
    testGivenAGuardedLayoutWhenItsGuard7
  )
})
