import { act, renderHook, waitFor } from '@testing-library/react'
import type { Location } from 'react-router'
import { IS_ROUTER_SYNC } from '../model/guard-navigation.model'
import type { CanDeactivateGuard } from '../utils/guard-types.utils'
import { guardedRouter, targetLocation } from './router.spec-setup'
import { useGuardDeactivation } from './use-guard-deactivation'
import type { UseGuardCheckOptions } from './use-guard-check'

interface Props {
  next: Location
  options?: UseGuardCheckOptions
}

const first = targetLocation('/first')
const second = targetLocation('/second')
const allow = () => true
const forbid = () => false
const routerSync: UseGuardCheckOptions = { guardsNavigationState: { [IS_ROUTER_SYNC]: true } }

function renderDeactivation(answer: CanDeactivateGuard, initialProps: Props) {
  const guard = vi.fn<CanDeactivateGuard>(answer)
  const { router, wrapper } = guardedRouter({ canDeactivate: [guard] })
  const hook = renderHook(({ next, options }: Props) => useGuardDeactivation(next, options), {
    wrapper,
    initialProps,
  })
  const checkedPaths = () => guard.mock.calls.map(([context]) => context.nextLocation.pathname)
  return { router, checkedPaths, ...hook }
}

describe('useGuardDeactivation enabling', () => {
  it('given a disabled check, when it is enabled for another location, then only that location was checked', async () => {
    const { result, rerender, checkedPaths } = renderDeactivation(allow, { next: first, options: { enabled: false } })

    rerender({ next: second, options: { enabled: true } })

    await waitFor(() => expect(result.current.lastResult).toBe(true))
    expect(checkedPaths()).toEqual(['/second'])
  })

  it('given a disabled check, when an enabled check has finished, then the disabled one has no result', async () => {
    const disabled = renderDeactivation(allow, { next: first, options: { enabled: false } })
    const enabled = renderDeactivation(allow, { next: first })

    await waitFor(() => expect(enabled.result.current.lastResult).toBe(true))

    expect(disabled.result.current.lastResult).toBeNull()
  })
})

describe('useGuardDeactivation result', () => {
  it('given a guard that allows leaving, when the hook runs, then the last result is true', async () => {
    const { result } = renderDeactivation(allow, { next: first })

    await waitFor(() => expect(result.current.lastResult).toBe(true))
  })

  it('given a callback, when the check finishes, then the callback receives the result', async () => {
    const onGuardCheck = vi.fn()

    renderDeactivation(allow, { next: first, options: { onGuardCheck } })

    await waitFor(() => expect(onGuardCheck.mock.calls).toEqual([[true]]))
  })

  it('given a guard that forbids leaving, when the hook runs, then the last result is false', async () => {
    const { result } = renderDeactivation(forbid, { next: first })

    await waitFor(() => expect(result.current.lastResult).toBe(false))
  })
})

describe('useGuardDeactivation modes', () => {
  it('given a router sync state, when the guard forbids leaving, then leaving is still allowed', async () => {
    const { result } = renderDeactivation(forbid, { next: first, options: routerSync })

    await waitFor(() => expect(result.current.lastResult).toBe(true))
  })
})

describe('useGuardDeactivation rechecks', () => {
  it('given a checked location, when another next location is set, then the guard checks the new one', async () => {
    const { result, rerender, checkedPaths } = renderDeactivation(allow, { next: first })
    await waitFor(() => expect(result.current.lastResult).toBe(true))

    rerender({ next: second })

    await waitFor(() => expect(checkedPaths()).toEqual(['/first', '/second']))
  })

  it('given a checked location, when the current location changes, then the guard checks again', async () => {
    const { router, result, checkedPaths } = renderDeactivation(allow, { next: first })
    await waitFor(() => expect(result.current.lastResult).toBe(true))

    await act(() => router.navigate('/elsewhere'))

    await waitFor(() => expect(checkedPaths()).toEqual(['/first', '/first']))
  })
})

describe('useGuardDeactivation without callback', () => {
  const unhandled = vi.fn()

  beforeEach(() => {
    process.on('unhandledRejection', unhandled)
  })

  afterEach(() => {
    process.off('unhandledRejection', unhandled)
  })

  it('given no callback, when the check finishes, then no error is left unhandled', async () => {
    const { result } = renderDeactivation(allow, { next: first })

    await waitFor(() => expect(result.current.lastResult).toBe(true))
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(unhandled).not.toHaveBeenCalled()
  })
})
