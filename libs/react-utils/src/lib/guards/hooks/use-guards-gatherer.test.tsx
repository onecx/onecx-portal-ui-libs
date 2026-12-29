import { act, render, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router'
import { useGuardsGatherer } from './use-guards-gatherer'
import { GuardsRegistry, GuardsRegistryContext } from '../connector/guards-registry'

const mockWarn = jest.fn()
jest.mock('../utils/logger.utils', () => ({
  createLogger: () => ({
    warn: (...args: unknown[]) => mockWarn(...args),
    debug: jest.fn(),
    error: jest.fn(),
    info: jest.fn(),
  }),
}))

const mockActivate = jest.fn()
const mockDeactivate = jest.fn()

jest.mock('../services/guards-gatherer', () => ({
  GuardsGatherer: jest.fn(() => ({
    activate: mockActivate,
    deactivate: mockDeactivate,
  })),
}))

// The real GuardsGatherer is used below, so its internal Gatherer must behave
// like the one in the unit tests: run the local guard callback instead of
// publishing the request on the accelerator topic (which would resolve to []
// when no other gatherer instances are registered).
jest.mock('@onecx/accelerator', () => {
  const actual = jest.requireActual('@onecx/accelerator')

  return {
    ...actual,
    Gatherer: jest.fn().mockImplementation((_name, _count, callback) => ({
      gather: (request: { url: string }) => Promise.resolve(callback({ url: request.url })),
      destroy: jest.fn(),
    })),
  }
})

function TestComponent({
  activate,
  onResult,
}: {
  activate?: boolean
  onResult?: (r: any) => void
} = {}) {
  const result = useGuardsGatherer(activate === undefined ? undefined : { activate })
  onResult?.(result)
  return null
}

describe('useGuardsGatherer', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  function renderInRouter(ui: React.ReactElement) {
    return render(<MemoryRouter>{ui}</MemoryRouter>)
  }

  it('returns a GuardsGatherer instance', async () => {
    let result: any
    renderInRouter(
      <TestComponent
        onResult={(r) => {
          result = r
        }}
      />
    )

    await waitFor(() => {
      expect(result).toBeDefined()
    })

    expect(typeof result.activate).toBe('function')
  })

  it('calls activate on mount when activate option is true (default)', async () => {
    renderInRouter(<TestComponent />)

    await waitFor(() => {
      expect(mockActivate).toHaveBeenCalled()
    })
  })

  it('calls deactivate on unmount', async () => {
    const { unmount } = renderInRouter(<TestComponent />)

    await waitFor(() => {
      expect(mockActivate).toHaveBeenCalled()
    })

    unmount()

    expect(mockDeactivate).toHaveBeenCalled()
  })

  it('does not call activate when activate option is false', async () => {
    renderInRouter(<TestComponent activate={false} />)

    await waitFor(() => {
      expect(mockActivate).not.toHaveBeenCalled()
    })
  })

  it('does not activate inside a GuardsConnector, which already answers guard checks', async () => {
    renderInRouter(
      <GuardsRegistryContext.Provider value={new GuardsRegistry()}>
        <TestComponent />
      </GuardsRegistryContext.Provider>
    )

    await waitFor(() => expect(mockWarn).toHaveBeenCalledWith(expect.stringContaining('inside a GuardsConnector')))
    expect(mockActivate).not.toHaveBeenCalled()
  })
})

/**
 * Integration checks with a real router (MemoryRouter) and the real
 * GuardsGatherer class.
 *
 * In react-router v7 (BrowserRouter-style routers) the navigate function
 * returned by useNavigate is re-created on every location change (its
 * useCallback depends on the current location pathname). The GuardsGatherer is
 * memoized on that navigate function, so a location change while a guard check
 * is pending re-runs the hook effect: the old gatherer is deactivated - which
 * settles the pending check with false - and a new one is activated. These
 * tests pin that behavior down.
 */
describe('useGuardsGatherer with a real router', () => {
  const realGuardsGatherer =
    jest.requireActual<typeof import('../services/guards-gatherer')>('../services/guards-gatherer').GuardsGatherer

  // The file-level mock replaces GuardsGatherer with a plain object. For
  // these integration checks the mock class is re-pointed at the real class,
  // so the hook receives instances with the real internal check map.
  const gathererMock = require('../services/guards-gatherer').GuardsGatherer as jest.Mock

  let latestGatherer: any
  let routerNavigate: any

  function GathererProbe() {
    latestGatherer = useGuardsGatherer()
    routerNavigate = useNavigate()
    return null
  }

  function renderProbe(initialEntries: string[]) {
    return render(
      <MemoryRouter initialEntries={initialEntries}>
        <Routes>
          <Route path="*" element={<GathererProbe />} />
        </Routes>
      </MemoryRouter>
    )
  }

  beforeEach(() => {
    jest.clearAllMocks()
    latestGatherer = undefined
    routerNavigate = undefined
    gathererMock.mockImplementation((navigate: any, controller?: any) => new realGuardsGatherer(navigate, controller))
  })

  it('deactivates the old gatherer and settles a pending check with false when the location changes mid-check', async () => {
    const { unmount } = renderProbe(['/start'])

    const firstGatherer = latestGatherer
    // Real class instance: gather() triggers the guard-check callback, which
    // navigates with guard-check state (replace: true) and registers a
    // pending resolver.
    const pendingCheck = firstGatherer.gather({ url: '/guarded' })

    await waitFor(() => {
      // The guard-check callback ran: it navigated to the guarded URL.
      expect(latestGatherer).toBeDefined()
    })

    // Any location change re-creates navigate (react-router v7 useCallback
    // depends on the location pathname), which re-runs the hook effect and
    // deactivates the old gatherer.
    act(() => {
      routerNavigate('/next', { replace: true })
    })

    await waitFor(() => {
      expect(latestGatherer).not.toBe(firstGatherer)
    })

    // The pending check did not hang: deactivation settled it with the
    // blocking answer (false).
    await expect(pendingCheck).resolves.toBe(false)
    unmount()
  })

  it('reuses the same gatherer when the location does not change (navigate identity stable)', async () => {
    const { unmount } = renderProbe(['/start'])

    const firstGatherer = latestGatherer

    // A stable navigate keeps the gatherer alive and its check map intact.
    const pendingCheck = firstGatherer.gather({ url: '/guarded' })
    firstGatherer.resolveRoute('/guarded', true)
    await expect(pendingCheck).resolves.toBe(true)
    expect(latestGatherer).toBe(firstGatherer)
    unmount()
  })
})
