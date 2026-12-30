import type { Mock } from 'vitest'
import { render, waitFor } from '@testing-library/react'
import type { WrappedGuards } from '../utils/wrap-guards.utils'
import * as GuardsHooks from './use-guard-deactivation'
import { useWrappedGuards } from './use-wrapped-guards'

vi.mock('react-router', () => ({
  useLocation: vi.fn(() => ({ key: 'loc', pathname: '/', search: '', hash: '', state: null })),
  useMatches: vi.fn(() => []),
  useNavigate: vi.fn(() => vi.fn()),
}))

vi.mock('./use-wrapped-guards', () => ({
  useWrappedGuards: vi.fn(),
}))

function makeWrappedGuards(canDeactivate: Mock): WrappedGuards {
  return {
    canMatch: vi.fn(async () => true),
    canActivateChild: vi.fn(async () => true),
    canActivate: vi.fn(async () => true),
    canDeactivate,
    guards: { canMatch: [], canActivateChild: [], canActivate: [], canDeactivate: [] },
  }
}

function TestComponent({
  onGuardCheck,
  enabled,
}: {
  onGuardCheck?: Mock
  enabled?: boolean
} = {}) {
  GuardsHooks.useGuardDeactivation({ pathname: '/next' } as any, { onGuardCheck, enabled })
  return null
}

describe('useGuardDeactivation', () => {
  it('runs canDeactivate for next location', async () => {
    const canDeactivate = vi.fn(async () => true)
    ;(useWrappedGuards as Mock).mockReturnValue(makeWrappedGuards(canDeactivate))

    render(<TestComponent />)

    await waitFor(() => {
      expect(canDeactivate).toHaveBeenCalled()
    })

    vi.restoreAllMocks()
  })

  it('calls onGuardCheck with deactivation result', async () => {
    const canDeactivate = vi.fn(async () => false)
    ;(useWrappedGuards as Mock).mockReturnValue(makeWrappedGuards(canDeactivate))
    const onGuardCheck = vi.fn()

    render(<TestComponent onGuardCheck={onGuardCheck} />)

    await waitFor(() => {
      expect(onGuardCheck).toHaveBeenCalledWith(false)
    })
  })

  it('does not run canDeactivate when disabled', async () => {
    const canDeactivate = vi.fn(async () => true)
    ;(useWrappedGuards as Mock).mockReturnValue(makeWrappedGuards(canDeactivate))

    render(<TestComponent enabled={false} />)

    await waitFor(() => {
      expect(canDeactivate).not.toHaveBeenCalled()
    })
  })
})
