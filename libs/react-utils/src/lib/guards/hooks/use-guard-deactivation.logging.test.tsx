import debug from 'debug'
import { renderHook, waitFor } from '@testing-library/react'
// Binds debug.log when loaded, so it has to be loaded before the spy.
import '@onecx/accelerator'
import { GuardsNavigationStateController } from '../services/guards-navigation-controller'
import { guardedRouter, targetLocation } from './router.spec-setup'

const namespaces = debug.disable()

describe('useGuardDeactivation failing check', () => {
  beforeEach(() => {
    debug.enable('@onecx/react-utils:guards:useGuardDeactivation:error')
    vi.spyOn(debug, 'log').mockImplementation(() => undefined)
  })

  afterEach(() => {
    vi.restoreAllMocks()
    debug.enable(namespaces)
  })

  it('given a check that fails, when the hook runs, then the failure is logged as an error', async () => {
    // Loaded inside the test so that a module that cannot create its logger fails it.
    const { useGuardDeactivation } = await import('./use-guard-deactivation')
    const { wrapper } = guardedRouter({ canDeactivate: [() => true] })
    const guardsNavigationState = new GuardsNavigationStateController().createNavigationRequestedState(
      Promise.reject(new Error('boom'))
    )
    const next = targetLocation('/next')

    renderHook(() => useGuardDeactivation(next, { guardsNavigationState }), { wrapper })

    await waitFor(() =>
      expect(debug.log).toHaveBeenCalledWith(
        expect.stringContaining('useGuardDeactivation:error canDeactivate check failed'),
        expect.objectContaining({ message: 'boom' })
      )
    )
  })
})
