import { act, renderHook } from '@testing-library/react'
import { createPath, type Location } from 'react-router'
import type { RefObject } from 'react'
import { EventsTopic } from '@onecx/integration-interface'
import type { SyncedNavigationApi } from '@onecx/react-webcomponents'
import { useLocationRevision } from './initial-route-gate-revision'
import { routeId, type GateState } from './initial-route-gate.model'

jest.mock('react-router', () => {
  const { TextDecoder, TextEncoder } = jest.requireActual('node:util')
  Object.assign(globalThis, { TextDecoder, TextEncoder })
  return jest.requireActual('react-router')
})

const mockError = jest.fn()
jest.mock('../utils/logger.utils', () => ({
  createLogger: () => ({ warn: jest.fn(), debug: jest.fn(), error: (...args: unknown[]) => mockError(...args) }),
}))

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

function createNavigation(overrides: Partial<SyncedNavigationApi> = {}): SyncedNavigationApi {
  return {
    entrypoint: 'app',
    subscribeLocationChanges: jest.fn(() => jest.fn()),
    subscribeShellLocationRequests: jest.fn(() => jest.fn()),
    subscribeShellLocationFailures: jest.fn(() => jest.fn()),
    subscribeBrowserTraversals: jest.fn(() => jest.fn()),
    isBrowserTraversalPending: jest.fn(() => false),
    ...overrides,
  } as unknown as SyncedNavigationApi
}

const flushPromises = () => act(() => new Promise((resolve) => setTimeout(resolve, 0)))

describe('useLocationRevision', () => {
  beforeEach(() => {
    mockError.mockClear()
    jest
      .mocked(EventsTopic)
      .mockImplementation(() => ({ publish: jest.fn(), destroy: jest.fn() }) as unknown as EventsTopic)
  })

  it('given a browser traversal started before the subscription, when the gate subscribes, then it is marked pending', () => {
    const state = createState()
    const navigation = createNavigation({ isBrowserTraversalPending: jest.fn(() => true) })

    renderHook(() => useLocationRevision(navigation, state))

    expect(state.current.traversalPending).toBe(true)
    expect(state.current.revision).toBe(1)
  })

  it('given the Shell reports a failed location, when the gate handles it, then a failed revert is logged', async () => {
    jest.mocked(EventsTopic).mockImplementationOnce(() => {
      throw new Error('events unavailable')
    })
    const subscribeShellLocationFailures = jest.fn((_listener: (failed: Location) => void) => jest.fn())
    const state = createState()
    renderHook(() => useLocationRevision(createNavigation({ subscribeShellLocationFailures }), state))
    const reportFailure = subscribeShellLocationFailures.mock.calls[0][0]

    act(() => reportFailure(location))
    await flushPromises()

    expect(state.current.failedShellTarget).toBe(createPath(location))
    expect(mockError).toHaveBeenCalledWith('Could not complete Shell guard check:', expect.any(Error))
  })
})
