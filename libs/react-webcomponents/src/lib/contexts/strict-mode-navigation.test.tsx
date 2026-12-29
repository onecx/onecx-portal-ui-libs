import { act, render, screen, waitFor } from '@testing-library/react'
import { base, resetScopingFixture } from '../../../test-support/synced-location-scoping.fixture'
import { deferredVerdict } from '../../../test-support/browser-traversal.fixture'
import { StrictMode, useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { SyncedRouterProvider } from './syncedLocationContext'
import { useSyncedNavigation, type SyncedNavigationGuard } from './syncedNavigation'

function StartupNavigation({ guard }: Readonly<{ guard: SyncedNavigationGuard }>) {
  const { registerNavigationGuard } = useSyncedNavigation()
  const navigate = useNavigate()
  const started = useRef(false)
  const { pathname } = useLocation()
  useLayoutEffect(() => {
    const unregister = registerNavigationGuard(guard)
    if (!started.current) {
      started.current = true
      navigate(`${base}/new`)
    }
    return unregister
  }, [guard, navigate, registerNavigationGuard])
  return <output data-testid="page">{pathname}</output>
}

describe('guarded startup navigation lifecycle', () => {
  beforeEach(resetScopingFixture)
  afterEach(() => jest.useRealTimers())
  it('given Strict Mode replay, allows a valid one-shot layout-effect navigation', async () => {
    const verdict = deferredVerdict()
    const guard = jest.fn(() => verdict.promise)
    render(
      <StrictMode>
        <SyncedRouterProvider entrypoint="remote">
          <StartupNavigation guard={guard} />
        </SyncedRouterProvider>
      </StrictMode>
    )
    await waitFor(() => expect(guard).toHaveBeenCalled())

    await act(async () => verdict.resolve(true))

    expect(await screen.findByTestId('page')).toHaveTextContent(`${base}/new`)
    expect(window.location.pathname).toBe(`${base}/new`)
  })
})

describe('guarded startup navigation lifecycle', () => {
  beforeEach(resetScopingFixture)
  afterEach(() => jest.useRealTimers())
  it('given a real unmount before a guard settles, does not navigate after unmount', async () => {
    const verdict = deferredVerdict()
    const guard = jest.fn(() => verdict.promise)
    const { unmount } = render(
      <SyncedRouterProvider entrypoint="remote">
        <StartupNavigation guard={guard} />
      </SyncedRouterProvider>
    )
    await waitFor(() => expect(guard).toHaveBeenCalled())

    act(() => {
      verdict.resolve(true)
      unmount()
    })
    await act(async () => {
      await Promise.resolve()
    })

    expect(window.location.pathname).toBe(base)
  })
})
