import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { useLayoutEffect } from 'react'
import {
  base,
  mfe,
  mockPublished,
  mountWithControls,
  resetScopingFixture,
} from '../../../test-support/synced-location-scoping.fixture'
import { deferredVerdict, TrackedNavigationProbe } from '../../../test-support/browser-traversal.fixture'
import { useLocation, useNavigate } from 'react-router'
import { useSyncedNavigation, type SyncedNavigationGuard } from './syncedNavigation'

function ListNavigationProbe({ guard }: Readonly<{ guard: SyncedNavigationGuard }>) {
  const { registerNavigationGuard } = useSyncedNavigation()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  useLayoutEffect(() => registerNavigationGuard(guard), [guard, registerNavigationGuard])
  return (
    <>
      <button onClick={() => navigate(`${base}/list`)}>Go list</button>
      <output data-testid="page">{pathname}</output>
    </>
  )
}

async function mountAndTraverseToList(children: React.ReactNode) {
  const { currentMfe$ } = mountWithControls('app', children)
  act(() => currentMfe$.next(mfe))
  await screen.findByTestId('page')
  act(() => {
    window.history.replaceState(null, '', `${base}/list`)
    window.dispatchEvent(new PopStateEvent('popstate'))
  })
}

describe('browser traversal settlement', () => {
  beforeEach(resetScopingFixture)
  afterEach(() => jest.useRealTimers())

  it('given an own navigation to the traversal target applied meanwhile, does not publish the traversal', async () => {
    const traversal = deferredVerdict()
    const guard: SyncedNavigationGuard = ({ action }) => (action === 'pop' ? traversal.promise : true)
    await mountAndTraverseToList(<ListNavigationProbe guard={guard} />)

    fireEvent.click(screen.getByText('Go list'))
    await act(async () => traversal.resolve(true))

    await waitFor(() => expect(screen.getByTestId('page')).toHaveTextContent(`${base}/list`))
    expect(mockPublished).toEqual([])
  })

  it('given a newer own navigation applied before a traversal redirect resolves, drops the stale redirect', async () => {
    const traversal = deferredVerdict()
    const destination = deferredVerdict()
    const guard: SyncedNavigationGuard = ({ action, to }) => {
      if (action === 'pop') return traversal.promise.then(() => ({ redirectTo: `${base}/redirected` }))
      return to.pathname === `${base}/new` ? destination.promise : true
    }
    await mountAndTraverseToList(<TrackedNavigationProbe guard={guard} />)

    fireEvent.click(screen.getByText('Track navigation'))
    await act(async () => destination.resolve(true))
    await waitFor(() => expect(screen.getByTestId('page')).toHaveTextContent(`${base}/new`))
    await act(async () => traversal.resolve(true))

    expect(window.location.pathname).toBe(`${base}/new`)
    expect(screen.getByTestId('page')).not.toHaveTextContent(`${base}/redirected`)
  })

  it('given a traversal redirect superseded by held own navigations, drops the redirect once they are denied', async () => {
    const traversal = deferredVerdict()
    const destination = deferredVerdict()
    const guard: SyncedNavigationGuard = ({ action, to }) => {
      if (action === 'pop') return traversal.promise.then(() => ({ redirectTo: `${base}/redirected` }))
      return to.pathname === `${base}/new` ? destination.promise : true
    }
    await mountAndTraverseToList(<TrackedNavigationProbe guard={guard} />)

    fireEvent.click(screen.getByText('Track navigation'))
    fireEvent.click(screen.getByText('Track navigation'))
    await act(async () => destination.resolve(false))
    await act(async () => traversal.resolve(true))

    await waitFor(() => expect(window.location.pathname).not.toBe(`${base}/redirected`))
    expect(screen.getByTestId('page')).not.toHaveTextContent(`${base}/redirected`)
    expect(mockPublished).toEqual([])
  })

  it('given a traversal that lands on the URL the router already observed, does not publish it', async () => {
    const traversal = deferredVerdict()
    const guard: SyncedNavigationGuard = ({ action }) => (action === 'pop' ? traversal.promise : true)
    const { currentMfe$ } = mountWithControls('app', <ListNavigationProbe guard={guard} />)
    act(() => currentMfe$.next(mfe))
    await screen.findByTestId('page')

    act(() => window.dispatchEvent(new PopStateEvent('popstate')))
    await act(async () => traversal.resolve(true))

    expect(window.location.pathname).toBe(base)
    expect(mockPublished).toEqual([])
  })
})
