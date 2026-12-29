import { act, renderHook } from '@testing-library/react'
import { createPath, type Location } from 'react-router'
import { EventsTopic } from '@onecx/integration-interface'
import type { RefObject } from 'react'
import type { GuardsRegistry } from './guards-registry'
import { useGateCheck } from './initial-route-gate-check'
import { routeId, type GateState } from './initial-route-gate.model'

jest.mock('react-router', () => {
  const { TextDecoder, TextEncoder } = jest.requireActual('node:util')
  Object.assign(globalThis, { TextDecoder, TextEncoder })
  return jest.requireActual('react-router')
})

const mockWarn = jest.fn()
const mockError = jest.fn()
jest.mock('../utils/logger.utils', () => ({
  createLogger: () => ({
    warn: (...args: unknown[]) => mockWarn(...args),
    debug: jest.fn(),
    error: (...args: unknown[]) => mockError(...args),
  }),
}))

jest.mock('ts-semaphore', () => ({
  __esModule: true,
  default: class {
    use<T>(task: () => Promise<T>) {
      return task()
    }
  },
}))

const mockPublish = jest.fn()
jest.mock('@onecx/integration-interface', () => ({
  ...jest.requireActual('@onecx/integration-interface'),
  EventsTopic: jest.fn(),
}))

const location: Location = { pathname: '/shell/app/orders', search: '', hash: '', state: null, key: 'k1' }

function createState(): RefObject<GateState> {
  return {
    current: {
      route: routeId(location),
      path: createPath(location),
      revision: 0,
      finished: false,
      traversalPending: false,
      redirects: new Set(),
    },
  }
}

function registryResolving(result: unknown): GuardsRegistry {
  return { canActivateWithRedirect: jest.fn().mockResolvedValue(result) } as unknown as GuardsRegistry
}

function renderCheck(options: {
  registry: GuardsRegistry
  state: RefObject<GateState>
  redirect?: jest.Mock
  approve?: jest.Mock
}) {
  const approve = options.approve ?? jest.fn()
  const redirect = options.redirect ?? jest.fn()
  renderHook(() =>
    useGateCheck({
      entrypoint: 'app',
      registry: options.registry,
      location,
      revision: 0,
      state: options.state,
      approve,
      redirect,
      appBasePath: '/shell',
    })
  )
  return { approve, redirect }
}

const flushPromises = () => act(() => new Promise((resolve) => setTimeout(resolve, 0)))

describe('useGateCheck', () => {
  beforeEach(() => {
    mockWarn.mockClear()
    mockError.mockClear()
    mockPublish.mockReset()
    jest
      .mocked(EventsTopic)
      .mockImplementation(() => ({ publish: mockPublish, destroy: jest.fn() }) as unknown as EventsTopic)
  })

  it('given the guard check rejects, when the check settles, then it denies and reverts the navigation', async () => {
    const registry = {
      canActivateWithRedirect: jest.fn().mockRejectedValue(new Error('guard exploded')),
    } as unknown as GuardsRegistry
    const { approve } = renderCheck({ registry, state: createState() })

    await flushPromises()

    expect(approve).not.toHaveBeenCalled()
    expect(mockWarn).toHaveBeenCalledWith(expect.stringContaining('Initial guard check failed'), expect.any(Error))
    expect(mockPublish).toHaveBeenCalledWith({ type: 'revertNavigation' })
  })

  it('given a redirect whose promise rejects, when it is attempted, then the navigation is reverted', async () => {
    const redirect = jest.fn().mockRejectedValue(new Error('navigation failed'))
    const { approve } = renderCheck({
      registry: registryResolving({ redirectTo: '/shell/other' }),
      state: createState(),
      redirect,
    })

    await flushPromises()

    expect(redirect).toHaveBeenCalledWith('/shell/other')
    expect(approve).not.toHaveBeenCalled()
    expect(mockWarn).toHaveBeenCalledWith(expect.stringContaining('Initial redirect failed'), expect.any(Error))
    expect(mockPublish).toHaveBeenCalledWith({ type: 'revertNavigation' })
  })

  it('given a redirect that throws synchronously, when it is attempted, then the navigation is reverted', async () => {
    const redirect = jest.fn(() => {
      throw new Error('sync failure')
    })
    renderCheck({ registry: registryResolving({ redirectTo: '/shell/other' }), state: createState(), redirect })

    await flushPromises()

    expect(redirect).toHaveBeenCalledWith('/shell/other')
    expect(mockPublish).toHaveBeenCalledWith({ type: 'revertNavigation' })
  })

  it('given the route changed while a redirect is pending, when it is denied, then the stale check does not revert', async () => {
    let settleRedirect: (outcome: 'denied') => void = () => undefined
    const redirect = jest.fn(
      () =>
        new Promise<'denied'>((resolve) => {
          settleRedirect = resolve
        })
    )
    const state = createState()
    renderCheck({ registry: registryResolving({ redirectTo: '/shell/other' }), state, redirect })
    await flushPromises()
    expect(redirect).toHaveBeenCalled()

    state.current.route = 'a-different-route'
    settleRedirect('denied')
    await flushPromises()

    expect(mockPublish).not.toHaveBeenCalled()
  })

  it('given the revision changed while a guard is pending, when the guard resolves, then it does not approve', async () => {
    let resolveGuard: (result: unknown) => void = () => undefined
    const registry = {
      canActivateWithRedirect: jest.fn(
        () =>
          new Promise((resolve) => {
            resolveGuard = resolve
          })
      ),
    } as unknown as GuardsRegistry
    const state = createState()
    const { approve } = renderCheck({ registry, state })

    state.current.revision = 1
    resolveGuard(true)
    await flushPromises()

    expect(approve).not.toHaveBeenCalled()
    expect(mockPublish).not.toHaveBeenCalled()
  })

  it('given the revert cannot be published, when the check denies, then the failure is logged', async () => {
    jest.mocked(EventsTopic).mockImplementationOnce(() => {
      throw new Error('events unavailable')
    })
    renderCheck({ registry: registryResolving(false), state: createState() })

    await flushPromises()

    expect(mockError).toHaveBeenCalledWith('Could not complete initial guard check:', expect.any(Error))
  })
})
