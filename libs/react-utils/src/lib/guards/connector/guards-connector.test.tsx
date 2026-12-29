import { act, render, screen } from '@testing-library/react'
import { StrictMode, type ReactNode } from 'react'
import { MemoryRouter, useLocation, useNavigate, type Location, type NavigateFunction } from 'react-router'
import type { SyncedLocationListener, SyncedNavigationApi, SyncedNavigationGuard } from '@onecx/react-webcomponents'
import { GUARD_MODE } from '../model/guard-navigation.model'
import { GuardsConnector } from './guards-connector'
import { GuardsRegistry } from './guards-registry'
import type { SyncedCanActivateGuard, SyncedCanDeactivateGuard } from './guards-registry'
import { useCanActivate, useCanDeactivate } from './use-synced-guards'

// react-router needs TextEncoder, which jsdom does not provide; set it before the module loads.
jest.mock('react-router', () => {
  const { TextDecoder, TextEncoder } = jest.requireActual('node:util')
  Object.assign(globalThis, { TextDecoder, TextEncoder })
  return jest.requireActual('react-router')
})

const mockGather = jest.fn()
const mockDestroy = jest.fn()
const mockGatherer = jest.fn()

jest.mock('@onecx/accelerator', () => ({
  ...jest.requireActual('@onecx/accelerator'),
  Gatherer: jest.fn().mockImplementation((...args: unknown[]) => {
    mockGatherer(...args)
    return { gather: mockGather, destroy: mockDestroy }
  }),
}))

const mockPublish = jest.fn()
const mockTopicDestroy = jest.fn()
jest.mock('@onecx/integration-interface', () => ({
  EventsTopic: jest.fn().mockImplementation(() => ({ publish: mockPublish, destroy: mockTopicDestroy })),
}))

const mockUseSyncedNavigation = jest.fn()
jest.mock('@onecx/react-webcomponents', () => ({
  useSyncedNavigation: () => mockUseSyncedNavigation(),
}))

const loc = (pathname: string, search = ''): Location => ({ pathname, search, hash: '', state: null, key: 'k' })

let navigationGuard: SyncedNavigationGuard | undefined
let locationListener: SyncedLocationListener | undefined
const unsubscribeLocationChanges = jest.fn()
const unregisterNavigationGuard = jest.fn()
let api: SyncedNavigationApi

function createApi(): SyncedNavigationApi {
  return {
    entrypoint: undefined,
    appBasePath: '/shell/app',
    registerNavigationGuard: jest.fn((guard: SyncedNavigationGuard) => {
      navigationGuard = guard
      return unregisterNavigationGuard
    }),
    subscribeLocationChanges: jest.fn((listener: SyncedLocationListener) => {
      locationListener = listener
      return unsubscribeLocationChanges
    }),
    toDeploymentRelativeUrl: jest.fn((url: string) =>
      url.startsWith('/shell/') ? url.slice('/shell'.length) : undefined
    ),
    toAbsoluteUrl: jest.fn((url: string) => `/shell${url}`),
  }
}

type GuardsProps = Readonly<{ canDeactivate?: SyncedCanDeactivateGuard; canActivate?: SyncedCanActivateGuard }>

function Guards({ canDeactivate, canActivate }: GuardsProps) {
  useCanDeactivate(canDeactivate ?? (() => true))
  useCanActivate('/shell/app/orders/:id', canActivate ?? (() => true))
  return null
}

let currentPathname: string | undefined
let routerNavigate: NavigateFunction | undefined

// Records what the router shows and exposes its navigate function to the specs.
function RouterProbe() {
  currentPathname = useLocation().pathname
  routerNavigate = useNavigate()
  return null
}

function renderConnector(guards: Parameters<typeof Guards>[0] = {}, initialEntry = '/shell/app/a') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <GuardsConnector
        canActivateGuards={
          api.entrypoint === 'app' && guards.canActivate
            ? [{ path: '/shell/app/orders/:id', guard: guards.canActivate }]
            : undefined
        }
      >
        <Guards {...guards} />
        <RouterProbe />
      </GuardsConnector>
    </MemoryRouter>
  )
}

const navigate = (to: Location, from = loc('/shell/app/a')) =>
  Promise.resolve(navigationGuard?.({ action: 'push', from, to }))
const flush = () => act(async () => undefined)
const guarded = '/shell/app/orders/5'

function initialGate(guard: SyncedCanActivateGuard, children?: ReactNode) {
  return (
    <MemoryRouter initialEntries={[guarded]}>
      <GuardsConnector canActivateGuards={[{ path: '/shell/app/orders/:id', guard }]}>
        <Guards />
        {children}
      </GuardsConnector>
    </MemoryRouter>
  )
}

describe('GuardsConnector', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    navigationGuard = undefined
    locationListener = undefined
    api = createApi()
    mockUseSyncedNavigation.mockImplementation(() => api)
    mockGather.mockResolvedValue([])
    mockPublish.mockResolvedValue(undefined)
  })

  describe('lifecycle', () => {
    it('creates the GuardGatherer v1 and registers one navigation guard on mount', () => {
      renderConnector()

      expect(mockGatherer).toHaveBeenCalledTimes(1)
      expect(mockGatherer).toHaveBeenCalledWith('GuardGatherer', 1, expect.any(Function))
      expect(api.registerNavigationGuard).toHaveBeenCalledTimes(1)
      expect(api.subscribeLocationChanges).toHaveBeenCalledTimes(1)
    })

    it('does not reconnect on re-render', () => {
      const { rerender } = renderConnector()
      rerender(
        <MemoryRouter initialEntries={['/shell/app/a']}>
          <GuardsConnector>
            <Guards />
          </GuardsConnector>
        </MemoryRouter>
      )

      expect(mockGatherer).toHaveBeenCalledTimes(1)
      expect(api.registerNavigationGuard).toHaveBeenCalledTimes(1)
    })

    it('unregisters the navigation guard and destroys the gatherer on unmount', () => {
      const { unmount } = renderConnector()
      unmount()

      expect(unregisterNavigationGuard).toHaveBeenCalledTimes(1)
      expect(unsubscribeLocationChanges).toHaveBeenCalledTimes(1)
      expect(mockDestroy).toHaveBeenCalledTimes(1)
    })
  })

  describe('own navigations (NAVIGATION_REQUESTED)', () => {
    it('asks the other apps with the deployment-relative URL', async () => {
      renderConnector()

      await navigate(loc('/shell/app/orders/1', '?tab=2'))

      expect(api.toDeploymentRelativeUrl).toHaveBeenCalledWith('/shell/app/orders/1?tab=2')
      expect(mockGather).toHaveBeenCalledWith({ url: '/app/orders/1?tab=2' })
    })

    it('normalises the URL like GuardsGatherer: leading slash, no trailing slash', async () => {
      renderConnector()
      jest.mocked(api.toDeploymentRelativeUrl).mockReturnValueOnce('app/orders/').mockReturnValueOnce('/')

      await navigate(loc('/shell/app/orders/'))
      await navigate(loc('/shell/'))

      expect(mockGather).toHaveBeenNthCalledWith(1, { url: '/app/orders' })
      expect(mockGather).toHaveBeenNthCalledWith(2, { url: '/' })
    })

    it('cancels without running local guards when another app denies', async () => {
      const canDeactivate = jest.fn(() => true)
      renderConnector({ canDeactivate })
      mockGather.mockResolvedValue([true, false])

      await expect(navigate(loc('/shell/app/orders/1'))).resolves.toBe(false)
      expect(canDeactivate).not.toHaveBeenCalled()
    })

    it('runs canDeactivate (from → to) and the matching canActivate guards when the other apps allow', async () => {
      const canDeactivate = jest.fn(() => true)
      const canActivate = jest.fn(() => true)
      renderConnector({ canDeactivate, canActivate })
      mockGather.mockResolvedValue([true])
      const from = loc('/shell/app/a')
      const to = loc('/shell/app/orders/1')

      await expect(navigate(to, from)).resolves.toBe(true)
      expect(canDeactivate).toHaveBeenCalledWith({
        location: from,
        nextLocation: to,
        mode: GUARD_MODE.NAVIGATION_REQUESTED,
      })
      expect(canActivate).toHaveBeenCalledWith({
        location: to,
        params: { id: '1' },
        mode: GUARD_MODE.NAVIGATION_REQUESTED,
      })
    })

    it('cancels when a local guard denies', async () => {
      renderConnector({ canActivate: () => false })

      await expect(navigate(loc('/shell/app/orders/1'))).resolves.toBe(false)
    })

    it('denies when gathering fails even if the local guards allow', async () => {
      renderConnector({ canDeactivate: () => true })
      mockGather.mockRejectedValue(new Error('Gatherer is not initialized'))

      await expect(navigate(loc('/shell/app/orders/1'))).resolves.toBe(false)
    })

    it('does not ask other apps for a target outside the deployment path', async () => {
      const canDeactivate = jest.fn(() => true)
      renderConnector({ canDeactivate })

      await expect(navigate(loc('/elsewhere'))).resolves.toBe(true)
      expect(mockGather).not.toHaveBeenCalled()
      expect(canDeactivate).toHaveBeenCalled()
    })
  })

  describe('guard checks of other apps (GUARD_CHECK)', () => {
    const answer = (url: string) =>
      (mockGatherer.mock.calls[0][2] as (request: { url: string }) => Promise<boolean>)({ url })

    it('runs canDeactivate from the current location to the requested URL and the matching canActivate', async () => {
      const canDeactivate = jest.fn(() => true)
      const canActivate = jest.fn(() => true)
      renderConnector({ canDeactivate, canActivate })

      await expect(answer('/app/orders/7?tab=2#top')).resolves.toBe(true)
      expect(api.toAbsoluteUrl).toHaveBeenCalledWith('/app/orders/7?tab=2#top')
      const target = expect.objectContaining({ pathname: '/shell/app/orders/7', search: '?tab=2', hash: '#top' })
      expect(canDeactivate).toHaveBeenCalledWith({
        location: expect.objectContaining({ pathname: '/shell/app/a' }),
        nextLocation: target,
        mode: GUARD_MODE.GUARD_CHECK,
      })
      expect(canActivate).toHaveBeenCalledWith({ location: target, params: { id: '7' }, mode: GUARD_MODE.GUARD_CHECK })
    })

    it('answers false when a local guard denies', async () => {
      renderConnector({ canDeactivate: () => false })

      await expect(answer('/app/b')).resolves.toBe(false)
    })

    it('does not navigate, ask other apps or consult the navigation guard', async () => {
      renderConnector({ canActivate: () => false })

      await expect(answer('/app/orders/1')).resolves.toBe(false)
      expect(currentPathname).toBe('/shell/app/a')
      expect(mockGather).not.toHaveBeenCalled()
    })

    it('checks from the location the router shows when asked, without reconnecting', async () => {
      const canDeactivate = jest.fn(() => true)
      renderConnector({ canDeactivate })
      await act(async () => {
        routerNavigate?.('/shell/app/c')
      })

      await answer('/app/d')
      expect(canDeactivate).toHaveBeenCalledWith(
        expect.objectContaining({ location: expect.objectContaining({ pathname: '/shell/app/c' }) })
      )
      expect(mockGatherer).toHaveBeenCalledTimes(1)
    })

    it('denies when the requested URL cannot be resolved', async () => {
      renderConnector({ canDeactivate: () => false })
      jest.mocked(api.toAbsoluteUrl).mockImplementationOnce(() => {
        throw new Error('bad url')
      })

      await expect(answer('/app/b')).resolves.toBe(false)
    })
  })

  describe('Shell follows (ROUTER_SYNC)', () => {
    const from = loc('/shell/app/a')
    const to = loc('/shell/app/orders/3')

    it('runs canDeactivate (from → to) and the matching canActivate guards', async () => {
      const canDeactivate = jest.fn(() => true)
      const canActivate = jest.fn(() => true)
      renderConnector({ canDeactivate, canActivate })

      locationListener?.({ source: 'shell', from, to })
      await flush()

      expect(canDeactivate).toHaveBeenCalledWith({ location: from, nextLocation: to, mode: GUARD_MODE.ROUTER_SYNC })
      expect(canActivate).toHaveBeenCalledWith({ location: to, params: { id: '3' }, mode: GUARD_MODE.ROUTER_SYNC })
    })

    it('starts the guards synchronously and returns without waiting for them', () => {
      const canDeactivate = jest.fn(() => new Promise<boolean>(() => undefined))
      renderConnector({ canDeactivate })

      expect(locationListener?.({ source: 'shell', from, to })).toBeUndefined()
      expect(canDeactivate).toHaveBeenCalledTimes(1)
    })

    it('ignores a denying result: nothing is navigated or published', async () => {
      renderConnector({ canDeactivate: () => false })

      locationListener?.({ source: 'shell', from, to })
      await flush()

      expect(currentPathname).toBe('/shell/app/a')
      expect(mockGather).not.toHaveBeenCalled()
    })

    it.each(['app', 'browser'] as const)('does not run guards for %s changes', async (source) => {
      const canDeactivate = jest.fn(() => true)
      renderConnector({ canDeactivate })

      locationListener?.({ source, from, to })
      await flush()

      expect(canDeactivate).not.toHaveBeenCalled()
    })

    it('catches a failing guard run', async () => {
      renderConnector()
      const failing = jest.spyOn(GuardsRegistry.prototype, 'canNavigate').mockRejectedValueOnce(new Error('boom'))

      expect(() => locationListener?.({ source: 'shell', from, to })).not.toThrow()
      await flush()

      expect(failing).toHaveBeenCalledWith(GUARD_MODE.ROUTER_SYNC, from, to)
      failing.mockRestore()
    })
  })

  describe('initial router sync (INITIAL_ROUTER_SYNC)', () => {
    beforeEach(() => {
      api.entrypoint = 'app'
    })

    it('runs the canActivate guards of the initial location for an app', async () => {
      const canActivate = jest.fn(() => true)
      const canDeactivate = jest.fn(() => true)
      renderConnector({ canActivate, canDeactivate }, guarded)
      await flush()

      expect(canActivate).toHaveBeenCalledTimes(1)
      expect(canActivate).toHaveBeenCalledWith({
        location: expect.objectContaining({ pathname: guarded }),
        params: { id: '5' },
        mode: GUARD_MODE.INITIAL_ROUTER_SYNC,
      })
      expect(canDeactivate).not.toHaveBeenCalled()
      expect(mockPublish).not.toHaveBeenCalled()
    })

    it('publishes revertNavigation when the initial location is denied, then destroys the topic', async () => {
      renderConnector({ canActivate: () => false }, guarded)
      await flush()

      expect(mockPublish).toHaveBeenCalledTimes(1)
      expect(mockPublish).toHaveBeenCalledWith({ type: 'revertNavigation' })
      expect(mockTopicDestroy).toHaveBeenCalledTimes(1)
    })

    it('destroys the topic when publishing fails', async () => {
      mockPublish.mockRejectedValueOnce(new Error('no postMessage'))
      renderConnector({ canActivate: () => false }, guarded)
      await flush()

      expect(mockTopicDestroy).toHaveBeenCalledTimes(1)
    })

    it('reverts once under StrictMode', async () => {
      render(<StrictMode>{initialGate(() => false)}</StrictMode>)
      await flush()

      expect(mockPublish).toHaveBeenCalledTimes(1)
    })

    it('does not revert after unmount', async () => {
      let deny: (value: boolean) => void = () => undefined
      const { unmount } = renderConnector({ canActivate: () => new Promise<boolean>((r) => (deny = r)) }, guarded)
      await flush()
      unmount()
      deny(false)
      await flush()

      expect(mockPublish).not.toHaveBeenCalled()
    })

    it('keeps the children hidden while the initial guards are pending', () => {
      render(initialGate(() => new Promise<boolean>(() => undefined), <span>content</span>))

      expect(screen.queryByText('content')).toBeNull()
    })

    it.each(['remote', undefined] as const)('does not run for entrypoint %s', async (entrypoint) => {
      api.entrypoint = entrypoint
      const canActivate = jest.fn(() => false)
      renderConnector({ canActivate }, guarded)
      await flush()

      expect(canActivate).not.toHaveBeenCalled()
      expect(mockPublish).not.toHaveBeenCalled()
    })
  })
})
