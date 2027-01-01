import { act, renderHook } from '@testing-library/react'
import type { WrappedGuards } from '../utils/wrap-guards.utils'
import { useGuardCheck } from './use-guard-check'
import { useWrappedGuards } from './use-wrapped-guards'

jest.mock('react-router', () => ({
  useLocation: jest.fn(),
  useMatches: jest.fn(() => []),
  useNavigate: jest.fn(() => jest.fn()),
}))

jest.mock('./use-wrapped-guards', () => ({
  useWrappedGuards: jest.fn(),
}))

jest.mock('../utils/logger.utils', () => {
  const mockLogger = {
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  }
  return {
    createLogger: jest.fn(() => mockLogger),
    __mockLogger: mockLogger,
  }
})

const { useLocation } = require('react-router')
const { __mockLogger: mockLogger } = require('../utils/logger.utils')

const locationA = { key: 'a', pathname: '/a', search: '', hash: '', state: null }
const locationB = { key: 'b', pathname: '/b', search: '', hash: '', state: null }

function makeWrapped(overrides: Partial<WrappedGuards> = {}): WrappedGuards {
  return {
    canMatch: jest.fn(async () => true),
    canActivateChild: jest.fn(async () => true),
    canActivate: jest.fn(async () => true),
    canDeactivate: jest.fn(async () => true),
    guards: { canMatch: [], canActivateChild: [], canActivate: [], canDeactivate: [] },
    ...overrides,
  }
}

function recordGuardResults() {
  const record = jest.fn()
  return {
    record,
    seen: () => record.mock.calls.map(([guardResult]) => guardResult),
  }
}

async function flushPendingChecks(): Promise<void> {
  await act(async () => undefined)
}

async function resolveWithTrue(pending: { resolve: (value: boolean) => void }): Promise<void> {
  await act(async () => {
    pending.resolve(true)
  })
}

function deferred(): { promise: Promise<boolean>; resolve: (value: boolean) => void } {
  let resolve!: (value: boolean) => void
  const promise = new Promise<boolean>((done) => {
    resolve = done
  })
  return { promise, resolve }
}

function renderSlowCheck(pending: { promise: Promise<boolean>; resolve: (value: boolean) => void }) {
  const wrapped = makeWrapped({ canMatch: jest.fn(() => pending.promise) })
  return { wrapped, pending }
}

function renderGuardCheck(wrapped: WrappedGuards, onGuardCheck?: (result: boolean) => void) {
  useLocation.mockReturnValue(locationA)
  ;(useWrappedGuards as jest.Mock).mockReturnValue(wrapped)
  return renderHook(() => useGuardCheck({ onGuardCheck }))
}

function renderGuardCheckWithInlineCallback(wrapped: WrappedGuards, onResult: (result: boolean) => void) {
  useLocation.mockReturnValue(locationA)
  ;(useWrappedGuards as jest.Mock).mockReturnValue(wrapped)
  return renderHook(() => useGuardCheck({ onGuardCheck: (result) => onResult(result) }))
}

function renderGuardCheckWithCallbackProp(wrapped: WrappedGuards, onGuardCheck: (result: boolean) => void) {
  useLocation.mockReturnValue(locationA)
  ;(useWrappedGuards as jest.Mock).mockReturnValue(wrapped)
  return renderHook(
    (props: { onGuardCheck: (result: boolean) => void }) => useGuardCheck({ onGuardCheck: props.onGuardCheck }),
    { initialProps: { onGuardCheck } }
  )
}

function moveToLocationBAndRerender(rerender: () => void): void {
  useLocation.mockReturnValue(locationB)
  ;(useWrappedGuards as jest.Mock).mockReturnValue(makeWrapped({ canMatch: jest.fn(async () => false) }))
  rerender()
}

function expectRejectionLoggedWithLocationKey(): void {
  expect(mockLogger.error).toHaveBeenCalledWith(
    'Guard check failed',
    expect.any(Error),
    expect.objectContaining({ locationKey: 'a' })
  )
}

describe('useGuardCheck', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('given the hook is used without options and the only guard check resolves true, when it completes, then lastResult is true', async () => {
    const { result } = renderGuardCheck(makeWrapped())

    await flushPendingChecks()

    expect(result.current.lastResult).toBe(true)
  })

  it('given a slow check for location A is pending and the location changes to B whose check finishes false, when the check for A resolves true later, then lastResult stays false and onGuardCheck is never called with true', async () => {
    const { wrapped: wrappedA, pending: pendingA } = renderSlowCheck(deferred())
    const recorded = recordGuardResults()
    const { result, rerender } = renderGuardCheck(wrappedA, recorded.record)

    moveToLocationBAndRerender(rerender)
    await flushPendingChecks()
    await resolveWithTrue(pendingA)

    expect(result.current.lastResult).toBe(false)
    expect(recorded.record).toHaveBeenCalledTimes(1)
    expect(recorded.seen()).not.toContain(true)
  })

  it('given a guard check rejects, when the hook runs, then the error is logged and lastResult and onGuardCheck are not updated', async () => {
    const wrapped = makeWrapped({ canMatch: jest.fn(() => Promise.reject(new Error('guard failed'))) })
    const recorded = recordGuardResults()
    const { result } = renderGuardCheck(wrapped, recorded.record)

    await flushPendingChecks()

    expectRejectionLoggedWithLocationKey()
    expect(recorded.record).not.toHaveBeenCalled()
    expect(result.current.lastResult).toBeNull()
  })

  it('given the guard check resolves true and onGuardCheck throws, when the hook runs, then the callback error is logged and lastResult is still true', async () => {
    const onGuardCheck = jest.fn(() => {
      throw new Error('callback failed')
    })

    const { result } = renderGuardCheck(makeWrapped(), onGuardCheck)

    await flushPendingChecks()

    expect(mockLogger.error).toHaveBeenCalledWith('onGuardCheck callback failed', expect.any(Error))
    expect(result.current.lastResult).toBe(true)
  })

  it('given a pending check and a caller that re-renders with an inline onGuardCheck of fresh identity, when the pending check resolves, then the check was not restarted and the result is reported through the callback and lastResult is set', async () => {
    const { wrapped, pending } = renderSlowCheck(deferred())
    const recorded = recordGuardResults()
    const { result, rerender } = renderGuardCheckWithInlineCallback(wrapped, recorded.record)

    rerender()
    await resolveWithTrue(pending)

    expect(wrapped.canMatch).toHaveBeenCalledTimes(1)
    expect(result.current.lastResult).toBe(true)
    expect(recorded.seen()).toEqual([true])
  })

  it('given a pending check and a caller that re-renders with a different onGuardCheck, when the pending check resolves, then only the latest callback receives the result', async () => {
    const { wrapped, pending } = renderSlowCheck(deferred())
    const firstCallback = jest.fn()
    const latestCallback = jest.fn()
    const { rerender } = renderGuardCheckWithCallbackProp(wrapped, firstCallback)

    rerender({ onGuardCheck: latestCallback })
    await resolveWithTrue(pending)

    expect(firstCallback).not.toHaveBeenCalled()
    expect(latestCallback).toHaveBeenCalledTimes(1)
    expect(latestCallback).toHaveBeenCalledWith(true)
  })
})
