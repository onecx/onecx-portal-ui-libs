import type { Mock } from 'vitest'
import { render, waitFor } from '@testing-library/react'
import type { WrappedGuards } from '../utils/wrap-guards.utils'
import * as GuardsHooks from './use-guard-check'
import { useWrappedGuards } from './use-wrapped-guards'

vi.mock('react-router', () => ({
  useLocation: vi.fn(() => ({ key: 'loc', pathname: '/', search: '', hash: '', state: null })),
  useMatches: vi.fn(() => []),
  useNavigate: vi.fn(() => vi.fn()),
}))

vi.mock('./use-wrapped-guards', () => ({
  useWrappedGuards: vi.fn(),
}))

describe('useGuardCheck', () => {
  it('runs canMatch -> canActivateChild -> canActivate sequence', async () => {
    const canMatch = vi.fn(async () => true)
    const canActivateChild = vi.fn(async () => true)
    const canActivate = vi.fn(async () => true)

    const wrapped: WrappedGuards = {
      canMatch,
      canActivateChild,
      canActivate,
      canDeactivate: vi.fn(async () => true),
      guards: { canMatch: [], canActivateChild: [], canActivate: [], canDeactivate: [] },
    }

    ;(useWrappedGuards as Mock).mockReturnValue(wrapped)

    const onGuardCheck = vi.fn()

    function TestComponent() {
      GuardsHooks.useGuardCheck({ onGuardCheck })
      return null
    }

    render(<TestComponent />)

    await waitFor(() => {
      expect(onGuardCheck).toHaveBeenCalledWith(true)
    })

    expect(canMatch).toHaveBeenCalled()
    expect(canActivateChild).toHaveBeenCalled()
    expect(canActivate).toHaveBeenCalled()
    expect(onGuardCheck).toHaveBeenCalledWith(true)

    vi.restoreAllMocks()
  })
})
