import { act, render, screen, waitFor } from '@testing-library/react'
import { Suspense, useLayoutEffect } from 'react'
import { useLocation } from 'react-router'
import { SyncedRouterProvider } from './syncedLocationContext'
import { useSyncedNavigation } from './syncedNavigation'

jest.mock('react-router', () => {
  const { TextDecoder, TextEncoder } = jest.requireActual('node:util')
  Object.assign(globalThis, { TextDecoder, TextEncoder })
  return jest.requireActual('react-router')
})

const mockPublish = jest.fn().mockResolvedValue(undefined)
const mockTopic = { subscribe: () => ({ unsubscribe: () => undefined }), publish: mockPublish }
jest.mock('@onecx/integration-interface', () => ({ CurrentLocationTopic: class {} }))
jest.mock('@onecx/react-integration-interface', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  return {
    AppStateContext: React.createContext({}),
    useTopic: () => mockTopic,
  }
})
jest.mock('@onecx/accelerator', () => ({ getLocation: () => ({ deploymentPath: '/app/' }) }))
jest.mock('../utils/logger.utils', () => ({
  createLogger: () => ({ error: jest.fn(), warn: jest.fn(), debug: jest.fn() }),
}))

function RouterProbe({ name, allowed }: Readonly<{ name: string; allowed: boolean }>) {
  const location = useLocation()
  const { registerNavigationGuard } = useSyncedNavigation()
  useLayoutEffect(() => registerNavigationGuard(() => allowed), [allowed, registerNavigationGuard])
  return <output data-testid={name}>{location.pathname}</output>
}

function FailingRouterProbe({ guard }: Readonly<{ guard: () => boolean | Promise<boolean> }>) {
  const { registerNavigationGuard } = useSyncedNavigation()
  useLayoutEffect(() => registerNavigationGuard(guard), [guard, registerNavigationGuard])
  return <output>{useLocation().pathname}</output>
}

const neverResolves = new Promise<never>(() => undefined)
function SuspendedDestination() {
  const { pathname } = useLocation()
  if (pathname === '/app/list') throw neverResolves
  return <output>{pathname}</output>
}

function mountRouters({ allowed }: { allowed: boolean }) {
  return render(
    <>
      <SyncedRouterProvider>
        <RouterProbe name="first" allowed />
      </SyncedRouterProvider>
      <SyncedRouterProvider>
        <RouterProbe name="second" allowed={allowed} />
      </SyncedRouterProvider>
    </>
  )
}

function traverse() {
  act(() => {
    window.history.replaceState(null, '', '/app/list')
    window.dispatchEvent(new PopStateEvent('popstate', { state: null }))
  })
}

beforeEach(() => {
  mockPublish.mockClear()
  window.history.replaceState({ shell: true }, '', '/app/edit')
})

it('given one mounted router rejects, keeps both routers at the restored location', async () => {
  mountRouters({ allowed: false })

  traverse()

  await waitFor(() => expect(window.location.pathname).toBe('/app/edit'))
  expect(screen.getByTestId('first').textContent).toBe('/app/edit')
  expect(screen.getByTestId('second').textContent).toBe('/app/edit')
  expect(mockPublish).not.toHaveBeenCalled()
})

it('given all mounted routers allow, follows once and publishes once', async () => {
  mountRouters({ allowed: true })

  traverse()

  await waitFor(() => expect(screen.getByTestId('second').textContent).toBe('/app/list'))
  expect(screen.getByTestId('first').textContent).toBe('/app/list')
  expect(mockPublish).toHaveBeenCalledTimes(1)
  expect(mockPublish).toHaveBeenCalledWith({ url: 'list', isFirst: false })
})

it('given a pending router unmounts, the remaining router finishes the traversal', async () => {
  const first = render(
    <SyncedRouterProvider>
      <FailingRouterProbe guard={() => neverResolves} />
    </SyncedRouterProvider>
  )
  const second = render(
    <SyncedRouterProvider>
      <RouterProbe name="remaining" allowed />
    </SyncedRouterProvider>
  )

  traverse()
  first.unmount()

  await waitFor(() => expect(second.getByTestId('remaining')).toHaveTextContent('/app/list'))
  expect(mockPublish).toHaveBeenCalledTimes(1)
})

it('given a denying router unmounts while another guard is pending, its vote no longer blocks', async () => {
  let resolveGuard: (allowed: boolean) => void = () => undefined
  const verdict = new Promise<boolean>((resolve) => {
    resolveGuard = resolve
  })
  const first = render(
    <SyncedRouterProvider>
      <FailingRouterProbe guard={() => false} />
    </SyncedRouterProvider>
  )
  const second = render(
    <SyncedRouterProvider>
      <FailingRouterProbe guard={() => verdict} />
    </SyncedRouterProvider>
  )

  traverse()
  await act(async () => {
    await Promise.resolve()
  })
  first.unmount()
  await act(async () => resolveGuard(true))

  expect(await second.findByText('/app/list')).toBeTruthy()
  expect(window.location.pathname).toBe('/app/list')
  expect(mockPublish).toHaveBeenCalledTimes(1)
})

it('given the chosen router suspends and unmounts, the traversal is still published once', async () => {
  const first = render(
    <Suspense fallback={<output>Loading</output>}>
      <SyncedRouterProvider>
        <SuspendedDestination />
      </SyncedRouterProvider>
    </Suspense>
  )
  const second = render(
    <SyncedRouterProvider>
      <RouterProbe name="remaining" allowed />
    </SyncedRouterProvider>
  )

  traverse()
  await waitFor(() => expect(second.getByTestId('remaining')).toHaveTextContent('/app/list'))
  first.unmount()

  expect(mockPublish).toHaveBeenCalledTimes(1)
  expect(mockPublish).toHaveBeenCalledWith({ url: 'list', isFirst: false })
})

it('given a synchronous publication failure, does not retry an uncertain delivery', async () => {
  mockPublish.mockImplementationOnce(() => {
    throw new Error('topic unavailable')
  })
  mountRouters({ allowed: true })

  traverse()

  await waitFor(() => expect(screen.getByTestId('second')).toHaveTextContent('/app/list'))
  expect(mockPublish).toHaveBeenCalledTimes(1)
  expect(mockPublish).toHaveBeenLastCalledWith({ url: 'list', isFirst: false })
})

it.each<[string, () => boolean | Promise<boolean>]>([
  [
    'throws',
    () => {
      throw new Error('guard failed')
    },
  ],
  ['rejects', () => Promise.reject(new Error('guard failed'))],
])('given a guard that %s, restores the browser location', async (_name, guard) => {
  render(
    <SyncedRouterProvider>
      <FailingRouterProbe guard={guard} />
    </SyncedRouterProvider>
  )

  traverse()

  await waitFor(() => expect(window.location.pathname).toBe('/app/edit'))
  expect(screen.getByText('/app/edit')).toBeTruthy()
  expect(mockPublish).not.toHaveBeenCalled()
})

it('given a multi-entry browser traversal is denied, replaces the destination without adding an entry', async () => {
  window.history.replaceState(null, '', '/app/list')
  window.history.pushState(null, '', '/app/middle')
  window.history.pushState(null, '', '/app/edit')
  const length = window.history.length
  mountRouters({ allowed: false })

  await act(async () => {
    const popped = new Promise<void>((resolve) => window.addEventListener('popstate', () => resolve(), { once: true }))
    window.history.go(-2)
    await popped
  })

  await waitFor(() => expect(window.location.pathname).toBe('/app/edit'))
  expect(window.history.length).toBe(length)
  expect(screen.getByTestId('first').textContent).toBe('/app/edit')
})
