import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import {
  base,
  mockPublished,
  mount,
  mountWithControls,
  resetScopingFixture,
} from '../../../test-support/synced-location-scoping.fixture'
import { deferredVerdict, NavigationProbe } from '../../../test-support/browser-traversal.fixture'
import type { SyncedNavigationGuard } from './syncedNavigation'

function setupTraversalHolds() {
  beforeEach(resetScopingFixture)
  afterEach(() => jest.useRealTimers())
}

describe('traversal holds during app navigation', () => {
  setupTraversalHolds()

  it('given a superseded own guard never settles, the latest denial releases the traversal', async () => {
    const traversal = deferredVerdict()
    const older = deferredVerdict()
    const own = jest.fn().mockReturnValueOnce(older.promise).mockResolvedValueOnce(false)
    const guard: SyncedNavigationGuard = ({ action }) => (action === 'pop' ? traversal.promise : own())
    mount('remote', <NavigationProbe guard={guard} />)

    act(() => {
      window.history.replaceState(null, '', `${base}/list`)
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    fireEvent.click(screen.getByText('Navigate'))
    fireEvent.click(screen.getByText('Navigate'))
    await act(async () => traversal.resolve(true))
    await waitFor(() => expect(screen.getByTestId('page')).toHaveTextContent(`${base}/list`))
    await act(async () => older.resolve(true))

    expect(window.location.pathname).toBe(`${base}/list`)
    expect(mockPublished).toEqual([{ url: 'sample-app/list', isFirst: false }])
  })
})

describe('traversal holds during app navigation', () => {
  setupTraversalHolds()
  it.each<[string, () => boolean | Promise<boolean>]>([
    [
      'throws',
      () => {
        throw new Error('guard failed')
      },
    ],
    ['rejects', () => Promise.reject(new Error('guard failed'))],
  ])('given a newer own guard that %s, denies it and releases the accepted traversal', async (_name, fail) => {
    const traversal = deferredVerdict()
    const guard: SyncedNavigationGuard = ({ action }) => (action === 'pop' ? traversal.promise : fail())
    mount('remote', <NavigationProbe guard={guard} />)

    act(() => {
      window.history.replaceState(null, '', `${base}/list`)
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    fireEvent.click(screen.getByText('Navigate'))
    await act(async () => traversal.resolve(true))

    expect(await screen.findByTestId('page')).toHaveTextContent(`${base}/list`)
    expect(mockPublished).toEqual([{ url: 'sample-app/list', isFirst: false }])
  })
})

describe('traversal holds during app navigation', () => {
  setupTraversalHolds()
  it('given the navigating router unmounts, its pending guard cannot hold the traversal open', async () => {
    const traversal = deferredVerdict()
    const own = deferredVerdict()
    const guard: SyncedNavigationGuard = ({ action }) => (action === 'pop' ? traversal.promise : own.promise)
    const first = mountWithControls('remote', <NavigationProbe guard={guard} />)
    mount('remote')

    act(() => {
      window.history.replaceState(null, '', `${base}/list`)
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    fireEvent.click(screen.getByText('Navigate'))
    await act(async () => traversal.resolve(true))
    expect(mockPublished).toHaveLength(0)
    first.unmount()
    expect(await screen.findByText(`${base}/list`)).toBeTruthy()
    await act(async () => own.resolve(true))

    expect(window.location.pathname).toBe(`${base}/list`)
    expect(mockPublished).toEqual([{ url: 'sample-app/list', isFirst: false }])
  })
})

describe('traversal holds during app navigation', () => {
  setupTraversalHolds()
  it('given a denying participant unmounts before checks finish, its vote no longer blocks', async () => {
    const traversal = deferredVerdict()
    const own = deferredVerdict()
    const deny = jest.fn(() => false)
    const first = mountWithControls('remote', <NavigationProbe guard={deny} />)
    const guard: SyncedNavigationGuard = ({ action }) => (action === 'pop' ? traversal.promise : own.promise)
    mount('remote', <NavigationProbe guard={guard} />)

    act(() => {
      window.history.replaceState(null, '', `${base}/list`)
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    fireEvent.click(screen.getAllByText('Navigate')[1])
    await act(async () => {
      await Promise.resolve()
    })
    expect(deny).toHaveBeenCalled()
    first.unmount()
    await act(async () => traversal.resolve(true))
    await act(async () => own.resolve(false))

    expect(await screen.findByTestId('page')).toHaveTextContent(`${base}/list`)
    expect(mockPublished).toEqual([{ url: 'sample-app/list', isFirst: false }])
  })
})
