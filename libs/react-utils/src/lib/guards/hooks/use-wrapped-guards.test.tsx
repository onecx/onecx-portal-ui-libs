import { act, renderHook, waitFor } from '@testing-library/react'
import type { NavigateFunction } from 'react-router'
import { GUARD_CHECK, GUARD_CHECK_KEY, IS_INITIAL_ROUTER_SYNC, IS_ROUTER_SYNC } from '../model/guard-navigation.model'
import { GuardsGatherer } from '../services/guards-gatherer'
import { guardedRouter } from './router.spec-setup'
import { useWrappedGuards, type UseWrappedGuardsOptions } from './use-wrapped-guards'

const gatherers: GuardsGatherer[] = []

function activeGatherer(navigate: NavigateFunction = vi.fn()): GuardsGatherer {
  const gatherer = new GuardsGatherer(navigate)
  gatherer.activate()
  gatherers.push(gatherer)
  return gatherer
}

function renderGuards(options?: UseWrappedGuardsOptions) {
  const { router, wrapper } = guardedRouter({ canActivate: [({ location }) => location.pathname !== '/'] })
  const hook = renderHook((props?: UseWrappedGuardsOptions) => useWrappedGuards(props), {
    wrapper,
    initialProps: options,
  })
  return { router, ...hook }
}

function deactivateGatherers(): void {
  gatherers.splice(0).forEach((gatherer) => gatherer.deactivate())
}

describe('useWrappedGuards helpers', () => {
  it('given no options, when the hook is rendered, then it returns the four guard helpers', () => {
    const { result } = renderGuards()

    expect(result.current).toMatchObject({
      canMatch: expect.any(Function),
      canActivateChild: expect.any(Function),
      canActivate: expect.any(Function),
      canDeactivate: expect.any(Function),
    })
  })

  it('given no options, when a helper is called, then the guards of the current route decide', async () => {
    const { result } = renderGuards()

    await expect(result.current.canActivate()).resolves.toBe(false)
  })
})

describe('useWrappedGuards memoization', () => {
  it('given unchanged options and location, when the hook re-renders, then the same helpers are returned', () => {
    const options: UseWrappedGuardsOptions = { guardsNavigationState: { [IS_ROUTER_SYNC]: true } }
    const { result, rerender } = renderGuards(options)
    const first = result.current

    rerender(options)

    expect(result.current).toBe(first)
  })

  it('given a changed location, when the hook re-renders, then the helpers judge the new location', async () => {
    const { router, result } = renderGuards()

    await act(() => router.navigate('/open'))

    await expect(result.current.canActivate()).resolves.toBe(true)
  })
})

describe('useWrappedGuards navigation state', () => {
  it('given a changed navigation state, when the hook re-renders, then the helpers follow the new mode', async () => {
    const { result, rerender } = renderGuards()

    rerender({ guardsNavigationState: { [IS_ROUTER_SYNC]: true } })

    await expect(result.current.canActivate()).resolves.toBe(true)
  })

  it('given an initial router sync state, when a helper is called, then the guards decide', async () => {
    const { result } = renderGuards({ guardsNavigationState: { [IS_INITIAL_ROUTER_SYNC]: true } })

    await expect(result.current.canActivate()).resolves.toBe(false)
  })
})

describe('useWrappedGuards gatherer', () => {
  afterEach(deactivateGatherers)

  it('given a guard check state and a gatherer, when a guard refuses, then the gathered check resolves to false', async () => {
    const navigate: NavigateFunction = vi.fn()
    const guardsGatherer = activeGatherer(navigate)
    const { result } = renderGuards({
      guardsNavigationState: { [GUARD_CHECK]: true, [GUARD_CHECK_KEY]: '1' },
      guardsGatherer,
    })
    const answers = activeGatherer().gather({ url: '/' })
    await waitFor(() => expect(navigate).toHaveBeenCalled())

    await result.current.canActivate()

    await expect(answers).resolves.toEqual([false])
  })

  it('given a gatherer added later, when a guard refuses, then the new gatherer is answered', async () => {
    const navigate: NavigateFunction = vi.fn()
    const guardsNavigationState = { [GUARD_CHECK]: true }
    const { result, rerender } = renderGuards({ guardsNavigationState })
    rerender({ guardsNavigationState, guardsGatherer: activeGatherer(navigate) })
    const answers = activeGatherer().gather({ url: '/' })
    await waitFor(() => expect(navigate).toHaveBeenCalled())

    await result.current.canActivate()

    await expect(answers).resolves.toEqual([false])
  })
})
