import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import {
  base,
  mfe,
  mockPublished,
  mountWithControls,
  resetScopingFixture,
} from '../../../test-support/synced-location-scoping.fixture'
import {
  deferredVerdict,
  NavigationProbe,
  TrackedNavigationProbe,
} from '../../../test-support/browser-traversal.fixture'
import type { SyncedNavigationGuard } from './syncedNavigation'

async function startRedirectDuringTraversal() {
  const traversal = deferredVerdict()
  const destination = deferredVerdict()
  const guard: SyncedNavigationGuard = ({ action, to }) => {
    if (action === 'pop') return traversal.promise
    return to.pathname === `${base}/new` ? { redirectTo: `${base}/redirected` } : destination.promise
  }
  const { currentMfe$ } = mountWithControls('app', <TrackedNavigationProbe guard={guard} />)
  act(() => currentMfe$.next(mfe))
  await screen.findByTestId('page')
  act(() => {
    window.history.replaceState(null, '', `${base}/list`)
    window.dispatchEvent(new PopStateEvent('popstate'))
  })
  fireEvent.click(screen.getByText('Track navigation'))
  return { traversal, destination }
}

async function startDocumentFallbackTraversal() {
  const traversal = deferredVerdict()
  const destination = deferredVerdict()
  const guard: SyncedNavigationGuard = ({ action, to }) => {
    if (action === 'pop') return traversal.promise
    return to.pathname === `${base}/new` ? { redirectTo: `${base}/list#fallback` } : destination.promise
  }
  const { currentMfe$ } = mountWithControls('app', <TrackedNavigationProbe guard={guard} />)
  act(() => currentMfe$.next(mfe))
  await screen.findByTestId('page')
  act(() => {
    window.history.replaceState(null, '', `${base}/list`)
    window.dispatchEvent(new PopStateEvent('popstate'))
  })
  return { traversal, destination }
}

describe('guarded redirects during browser traversal', () => {
  beforeEach(resetScopingFixture)
  afterEach(() => jest.useRealTimers())

  it('given an accepted traversal and newer allowed redirect, applies only the redirected destination', async () => {
    const { traversal, destination } = await startRedirectDuringTraversal()
    await act(async () => traversal.resolve(true))
    expect(screen.getByTestId('page')).toHaveTextContent(base)

    await act(async () => destination.resolve(true))

    await waitFor(() => expect(screen.getByTestId('page')).toHaveTextContent(`${base}/redirected`))
    await waitFor(() => expect(screen.getByTestId('outcome')).toHaveTextContent('applied'))
    expect(mockPublished).toEqual([])
  })

  it('given a denied redirected destination, releases and reports the accepted traversal', async () => {
    const { traversal, destination } = await startRedirectDuringTraversal()
    await act(async () => traversal.resolve(true))

    await act(async () => destination.resolve(false))

    await waitFor(() => expect(screen.getByTestId('page')).toHaveTextContent(`${base}/list`))
    await waitFor(() => expect(screen.getByTestId('outcome')).toHaveTextContent('applied'))
    expect(mockPublished).toEqual([{ url: 'sample-app/list', isFirst: false }])
  })
})

const redirectingTraversal: SyncedNavigationGuard = ({ action, to }) =>
  action === 'pop' && to.pathname === `${base}/list` ? { redirectTo: `${base}/redirected` } : true

async function traverseToList(children: ReactNode) {
  const { currentMfe$ } = mountWithControls('app', children)
  act(() => currentMfe$.next(mfe))
  await screen.findAllByTestId('page')
  act(() => {
    window.history.replaceState(null, '', `${base}/list`)
    window.dispatchEvent(new PopStateEvent('popstate'))
  })
}

describe('traversal guard redirects', () => {
  beforeEach(resetScopingFixture)

  it('given a redirecting traversal guard, when the user goes back, then the redirect replaces the entry', async () => {
    await traverseToList(<NavigationProbe guard={redirectingTraversal} />)

    await waitFor(() => expect(screen.getByTestId('page')).toHaveTextContent(`${base}/redirected`))
    expect(window.location.pathname).toBe(`${base}/redirected`)
    expect(mockPublished).toEqual([])
  })

  it('given another traversal guard denies, when the user goes back, then the redirect is not applied', async () => {
    await traverseToList(
      <>
        <NavigationProbe guard={redirectingTraversal} />
        <NavigationProbe guard={() => false} />
      </>
    )

    await waitFor(() => expect(window.location.pathname).toBe(base))
    await act(async () => undefined)
    expect(screen.getAllByTestId('page')[0]).toHaveTextContent(base)
    expect(window.location.pathname).toBe(base)
  })
})

describe('guarded redirects during browser traversal', () => {
  beforeEach(resetScopingFixture)
  afterEach(() => jest.useRealTimers())
  it('given a document-navigation fallback, discards the older accepted traversal', async () => {
    const { traversal, destination } = await startDocumentFallbackTraversal()
    const history = jest.spyOn(window.history, 'replaceState').mockImplementation(() => {
      throw new DOMException('history limit reached', 'SecurityError')
    })
    try {
      fireEvent.click(screen.getByText('Track navigation'))
      await act(async () => traversal.resolve(true))
      await act(async () => destination.resolve(true))

      expect(window.location.hash).toBe('#fallback')
      expect(screen.getByTestId('outcome')).toHaveTextContent('applied')
      expect(screen.getByTestId('page').textContent).toBe(base)
      expect(mockPublished).toEqual([])
    } finally {
      history.mockRestore()
    }
  })
})

function redirectAfter(verdict: Promise<boolean>): Promise<{ redirectTo: string }> {
  return verdict.then(() => ({ redirectTo: `${base}/redirected` }))
}

function ownNavigationGuard(destination: Promise<boolean>): SyncedNavigationGuard {
  return ({ action, to }) => (action !== 'pop' && to.pathname === `${base}/new` ? destination : true)
}

async function mountRouter(children: ReactNode) {
  const { currentMfe$ } = mountWithControls('app', children)
  act(() => currentMfe$.next(mfe))
  await waitFor(() => expect(screen.getAllByTestId('page').length).toBeGreaterThan(0))
}

function traverseToPendingList() {
  act(() => {
    window.history.replaceState(null, '', `${base}/list`)
    window.dispatchEvent(new PopStateEvent('popstate'))
  })
}

async function testPendingOwnNavigationWinsOverRedirect() {
  const traversal = deferredVerdict()
  const destination = deferredVerdict()
  const own = ownNavigationGuard(destination.promise)
  const guard: SyncedNavigationGuard = (request) =>
    request.action === 'pop' ? redirectAfter(traversal.promise) : own(request)
  await mountRouter(<TrackedNavigationProbe guard={guard} />)
  traverseToPendingList()
  fireEvent.click(screen.getByText('Track navigation'))

  await act(async () => traversal.resolve(true))
  await act(async () => destination.resolve(true))

  await waitFor(() => expect(screen.getByTestId('outcome')).toHaveTextContent('applied'))
  expect(screen.getByTestId('page')).toHaveTextContent(`${base}/new`)
  expect(window.location.pathname).toBe(`${base}/new`)
}

async function testOtherRouterOwnNavigationWinsOverRedirect() {
  const traversal = deferredVerdict()
  const destination = deferredVerdict()
  await mountRouter(
    <NavigationProbe guard={({ action }) => (action === 'pop' ? redirectAfter(traversal.promise) : true)} />
  )
  await mountRouter(<TrackedNavigationProbe guard={ownNavigationGuard(destination.promise)} />)
  traverseToPendingList()
  fireEvent.click(screen.getByText('Track navigation'))

  await act(async () => traversal.resolve(true))
  await act(async () => destination.resolve(true))

  await waitFor(() => expect(screen.getByTestId('outcome')).toHaveTextContent('applied'))
  expect(window.location.pathname).toBe(`${base}/new`)
  expect(screen.getAllByTestId('page')[1]).toHaveTextContent(`${base}/new`)
}

describe('traversal guard redirects during a newer own navigation', () => {
  beforeEach(resetScopingFixture)
  afterEach(() => jest.useRealTimers())

  it(
    'given a pending own navigation, when the traversal redirects, then the allowed own navigation wins',
    testPendingOwnNavigationWinsOverRedirect
  )

  it(
    'given another router navigates, when this router redirects, then the own navigation wins',
    testOtherRouterOwnNavigationWinsOverRedirect
  )
})
