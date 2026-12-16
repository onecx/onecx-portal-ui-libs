import { render, screen } from '@testing-library/react'
import { Suspense } from 'react'
import type { ReactNode } from 'react'
import type { Location } from 'react-router'
import { GUARD_MODE } from '../model/guard-navigation.model'
import { GuardsRegistry, GuardsRegistryContext } from './guards-registry'
import type { SyncedCanActivateGuard, SyncedCanDeactivateGuard } from './guards-registry'
import { useCanActivate, useCanDeactivate } from './use-synced-guards'

// react-router needs TextEncoder, which jsdom does not provide; set it before the module loads.
jest.mock('react-router', () => {
  const { TextDecoder, TextEncoder } = jest.requireActual('node:util')
  Object.assign(globalThis, { TextDecoder, TextEncoder })
  return jest.requireActual('react-router')
})

const loc = (pathname: string): Location => ({ pathname, search: '', hash: '', state: null, key: pathname })
const from = loc('/app/a')
const to = loc('/app/orders/1')

function Deactivate({ guard }: Readonly<{ guard: SyncedCanDeactivateGuard }>) {
  useCanDeactivate(guard)
  return null
}

function Activate({ path, guard }: Readonly<{ path: string | string[]; guard: SyncedCanActivateGuard }>) {
  useCanActivate(path, guard)
  return null
}

function PendingContent(): never {
  throw pendingContent
}

const pendingContent = new Promise<never>(() => undefined)

function GuardRegistrant({
  canActivate,
  canDeactivate,
}: Readonly<{ canActivate: SyncedCanActivateGuard; canDeactivate: SyncedCanDeactivateGuard }>) {
  useCanActivate('/app/orders/:id', canActivate)
  useCanDeactivate(canDeactivate)
  return null
}

function SuspendedGuardTree({
  suspended,
  canActivate,
  canDeactivate,
}: Readonly<{
  suspended: boolean
  canActivate: SyncedCanActivateGuard
  canDeactivate: SyncedCanDeactivateGuard
}>) {
  return (
    <Suspense fallback={<output data-testid="suspended">Loading</output>}>
      <GuardRegistrant canActivate={canActivate} canDeactivate={canDeactivate} />
      {suspended && <PendingContent />}
    </Suspense>
  )
}

function withRegistry(registry: GuardsRegistry, children: ReactNode) {
  return <GuardsRegistryContext.Provider value={registry}>{children}</GuardsRegistryContext.Provider>
}

describe('useCanDeactivate', () => {
  it('registers the guard while mounted and unregisters it on unmount', async () => {
    const registry = new GuardsRegistry()
    const guard = jest.fn(() => false)
    const { unmount } = render(withRegistry(registry, <Deactivate guard={guard} />))

    await expect(registry.canNavigate(GUARD_MODE.NAVIGATION_REQUESTED, from, to)).resolves.toBe(false)
    expect(guard).toHaveBeenCalledWith({ location: from, nextLocation: to, mode: GUARD_MODE.NAVIGATION_REQUESTED })

    unmount()
    await expect(registry.canNavigate(GUARD_MODE.NAVIGATION_REQUESTED, from, to)).resolves.toBe(true)
  })

  it('uses the latest guard without re-registering on re-render', async () => {
    const registry = new GuardsRegistry()
    const addSpy = jest.spyOn(registry, 'addCanDeactivate')
    const first = jest.fn(() => false)
    const second = jest.fn(() => true)
    const { rerender } = render(withRegistry(registry, <Deactivate guard={first} />))
    rerender(withRegistry(registry, <Deactivate guard={second} />))

    await expect(registry.canNavigate(GUARD_MODE.NAVIGATION_REQUESTED, from, to)).resolves.toBe(true)
    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalled()
    expect(addSpy).toHaveBeenCalledTimes(1)
  })

  it('throws outside a GuardsConnector', () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined)
    expect(() => render(<Deactivate guard={() => true} />)).toThrow(
      'useCanDeactivate must be used within a GuardsConnector'
    )
  })
})

const testRegistersTheGuardForASinglePath1 = async () => {
  const registry = new GuardsRegistry()
  const guard = jest.fn(() => false)
  const { unmount } = render(withRegistry(registry, <Activate path="/app/orders/:id" guard={guard} />))

  await expect(registry.canActivate(GUARD_MODE.NAVIGATION_REQUESTED, to)).resolves.toBe(false)
  expect(guard).toHaveBeenCalledWith({ location: to, params: { id: '1' }, mode: GUARD_MODE.NAVIGATION_REQUESTED })

  unmount()
  await expect(registry.canActivate(GUARD_MODE.NAVIGATION_REQUESTED, to)).resolves.toBe(true)
}

const testAcceptsSeveralPaths2 = async () => {
  const registry = new GuardsRegistry()
  const guard = jest.fn(() => false)
  render(withRegistry(registry, <Activate path={['/app/customers', '/app/orders/*']} guard={guard} />))

  await expect(registry.canActivate(GUARD_MODE.NAVIGATION_REQUESTED, to)).resolves.toBe(false)
}

const testUsesTheLatestPathAndGuardWithout3 = async () => {
  const registry = new GuardsRegistry()
  const addSpy = jest.spyOn(registry, 'addCanActivate')
  const first = jest.fn(() => true)
  const second = jest.fn(() => false)
  const { rerender } = render(withRegistry(registry, <Activate path="/app/a" guard={first} />))
  rerender(withRegistry(registry, <Activate path={['/app/orders/:id']} guard={second} />))

  await expect(registry.canActivate(GUARD_MODE.NAVIGATION_REQUESTED, to)).resolves.toBe(false)
  expect(first).not.toHaveBeenCalled()
  expect(addSpy).toHaveBeenCalledTimes(1)
}

const testGivenDynamicGuardsInVisibleSuspenseContent4 = async () => {
  const registry = new GuardsRegistry()
  const canActivate = jest.fn(() => false)
  const canDeactivate = jest.fn(() => false)
  const guards = { canActivate, canDeactivate }
  const visible = withRegistry(registry, <SuspendedGuardTree suspended={false} {...guards} />)
  const hidden = withRegistry(registry, <SuspendedGuardTree suspended={true} {...guards} />)
  const { rerender } = render(visible)

  await expect(registry.canNavigate(GUARD_MODE.NAVIGATION_REQUESTED, from, to)).resolves.toBe(false)
  rerender(hidden)

  expect(await screen.findByTestId('suspended')).toBeInTheDocument()
  await expect(registry.canNavigate(GUARD_MODE.NAVIGATION_REQUESTED, from, to)).resolves.toBe(true)
  expect(canActivate).toHaveBeenCalledTimes(1)
  expect(canDeactivate).toHaveBeenCalledTimes(1)

  rerender(visible)

  await expect(registry.canNavigate(GUARD_MODE.NAVIGATION_REQUESTED, from, to)).resolves.toBe(false)
  expect(canActivate).toHaveBeenCalledTimes(2)
  expect(canDeactivate).toHaveBeenCalledTimes(2)
}

const testThrowsOutsideAGuardsConnector5 = () => {
  jest.spyOn(console, 'error').mockImplementation(() => undefined)
  expect(() => render(<Activate path="/x" guard={() => true} />)).toThrow(
    'useCanActivate must be used within a GuardsConnector'
  )
}

describe('useCanActivate', () => {
  it('registers the guard for a single path while mounted', testRegistersTheGuardForASinglePath1)

  it('accepts several paths', testAcceptsSeveralPaths2)

  it('uses the latest path and guard without re-registering on re-render', testUsesTheLatestPathAndGuardWithout3)

  it(
    'given dynamic guards in visible Suspense content, when hidden and revealed, then unregisters and restores guards',
    testGivenDynamicGuardsInVisibleSuspenseContent4
  )

  it('throws outside a GuardsConnector', testThrowsOutsideAGuardsConnector5)
})
