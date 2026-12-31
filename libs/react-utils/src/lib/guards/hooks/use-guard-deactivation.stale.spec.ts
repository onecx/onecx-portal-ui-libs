import type { Location } from 'react-router'
import { useLocation } from 'react-router'
import { renderHook, waitFor } from '@testing-library/react'
import type { Mock } from 'vitest'
import * as loggerMock from '../utils/logger.utils'
import { location, makeWrappedGuards } from './guard-deactivation.spec-setup'
import { useGuardDeactivation } from './use-guard-deactivation'
import { useWrappedGuards } from './use-wrapped-guards'

vi.mock('react-router', () => ({
  useLocation: vi.fn(() => ({ key: 'a', pathname: '/', search: '', hash: '', state: null })),
}))

vi.mock('./use-wrapped-guards', () => ({
  useWrappedGuards: vi.fn(),
}))

vi.mock('../utils/logger.utils', () => {
  const mockLogger = {
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  }
  return {
    createLogger: () => mockLogger,
    __mockLogger: mockLogger,
  }
})

const mockError = (loggerMock as unknown as { __mockLogger: { error: Mock } }).__mockLogger.error

const useLocationMock = useLocation as Mock
const useWrappedGuardsMock = useWrappedGuards as Mock

const nextLocation: Location = location('next')

function resetLocation(key: string): void {
  mockError.mockClear()
  useLocationMock.mockReturnValue(location(key))
}

describe('useGuardDeactivation (stale check)', () => {
  beforeEach(() => {
    resetLocation('a')
  })

  it('given a check for an earlier location that resolves after a newer check, when the stale check resolves, then its result is not reported', async () => {
    let resolveStale: (result: boolean) => void = (result) => result
    const staleCheck = new Promise<boolean>((resolve) => {
      resolveStale = resolve
    })
    const canDeactivate = vi
      .fn()
      .mockImplementationOnce(() => staleCheck)
      .mockResolvedValue(false)
    useWrappedGuardsMock.mockReturnValue(makeWrappedGuards(canDeactivate))
    const onGuardCheck = vi.fn()

    const { result, rerender } = renderHook(() => useGuardDeactivation(nextLocation, { onGuardCheck }))
    useLocationMock.mockReturnValue(location('b'))
    rerender()

    await waitFor(() => {
      expect(canDeactivate).toHaveBeenCalledTimes(2)
    })

    resolveStale(true)
    await new Promise((resolve) => {
      setTimeout(resolve, 0)
    })

    expect(onGuardCheck).not.toHaveBeenCalledWith(true)
    expect(onGuardCheck).toHaveBeenCalledTimes(1)
    await waitFor(() => {
      expect(result.current.lastResult).toBe(false)
    })
  })
})

describe('useGuardDeactivation (failing and single checks)', () => {
  beforeEach(() => {
    resetLocation('a')
  })

  it('given a rejecting deactivation check, when the hook runs, then the error is logged and no result is reported', async () => {
    useWrappedGuardsMock.mockReturnValue(
      makeWrappedGuards(
        vi.fn(async () => {
          throw new Error('deactivation failed')
        })
      )
    )
    const onGuardCheck = vi.fn()

    const { result } = renderHook(() => useGuardDeactivation(nextLocation, { onGuardCheck }))

    await waitFor(() => {
      expect(mockError).toHaveBeenCalled()
    })

    expect(onGuardCheck).not.toHaveBeenCalled()
    expect(result.current.lastResult).toBeNull()
  })

  it('given a single deactivation check, when it resolves, then the callback is called once with the result', async () => {
    useWrappedGuardsMock.mockReturnValue(makeWrappedGuards(vi.fn(async () => true)))
    const onGuardCheck = vi.fn()

    const { result } = renderHook(() => useGuardDeactivation(nextLocation, { onGuardCheck }))

    await waitFor(() => {
      expect(onGuardCheck).toHaveBeenCalledTimes(1)
    })

    expect(onGuardCheck).toHaveBeenCalledWith(true)
    expect(result.current.lastResult).toBe(true)
  })

  it('given a deactivation check without options, when it resolves, then the last result is the check result', async () => {
    useWrappedGuardsMock.mockReturnValue(makeWrappedGuards(vi.fn(async () => true)))

    const { result } = renderHook(() => useGuardDeactivation(nextLocation))

    await waitFor(() => {
      expect(result.current.lastResult).toBe(true)
    })
  })
})

describe('useGuardDeactivation (disabled check)', () => {
  beforeEach(() => {
    resetLocation('a')
  })

  it('given a disabled deactivation check, when the hook runs, then no check is run and no result is reported', async () => {
    const canDeactivate = vi.fn(async () => true)
    useWrappedGuardsMock.mockReturnValue(makeWrappedGuards(canDeactivate))

    const { result } = renderHook(() => useGuardDeactivation(nextLocation, { enabled: false }))

    await new Promise((resolve) => {
      setTimeout(resolve, 0)
    })

    expect(canDeactivate).not.toHaveBeenCalled()
    expect(result.current.lastResult).toBeNull()
  })
})
