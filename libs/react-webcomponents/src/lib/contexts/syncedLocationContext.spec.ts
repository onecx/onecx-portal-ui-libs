import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { TextDecoder, TextEncoder } from 'node:util'
import { createElement, Fragment, Suspense, useContext } from 'react'
import type { CurrentLocationTopicPayload, MfeInfo } from '@onecx/integration-interface'
import type { Navigator } from 'react-router'
import type { SyncedNavigationRequest } from './syncedNavigation'
import { ReplaySubject } from 'rxjs'

const loggerError = jest.fn()
const loggerWarn = jest.fn()
const loggerDebug = jest.fn()

Object.assign(globalThis, { TextDecoder, TextEncoder })

const historyMethodsBeforeContextImport = {
  pushState: window.history.pushState,
  replaceState: window.history.replaceState,
}

const { Route, Routes, UNSAFE_NavigationContext, useLocation, useNavigate } =
  jest.requireActual<typeof import('react-router')>('react-router')
const { SyncedRouterProvider, SyncedLocationContext } =
  jest.requireActual<typeof import('./syncedLocationContext')>('./syncedLocationContext')
const { useSyncedNavigation } = jest.requireActual<typeof import('./syncedNavigation')>('./syncedNavigation')
const { useAppHref } = jest.requireActual<typeof import('../hooks/useAppHref')>('../hooks/useAppHref')

const appBase = '/app/sample-app'
const shellPrefix = '/app/'
// The shell publishes deployment-relative URLs (no leading slash); tests keep writing absolute URLs.
const toShellForm = (url: string) => (url.startsWith(shellPrefix) ? url.slice(shellPrefix.length) : url)
const toAbsoluteForm = (url: string) => (url.startsWith('/') ? url : `${shellPrefix}${url}`)
const toShellPayload = (payload: CurrentLocationTopicPayload): CurrentLocationTopicPayload => ({
  ...payload,
  url: payload.url === undefined ? undefined : toShellForm(payload.url),
})
const toAbsolutePayload = (payload: CurrentLocationTopicPayload): CurrentLocationTopicPayload => ({
  ...payload,
  url: payload.url === undefined ? undefined : toAbsoluteForm(payload.url),
})
const mockLocationListeners: ((location: CurrentLocationTopicPayload) => void)[] = []
const mockPublishedLocations: CurrentLocationTopicPayload[] = []
let mockSubscribeCalls = 0
let shouldPublishReject = false
let mockDeferEchoes = false
const mockDeferredEchoes: CurrentLocationTopicPayload[] = []
let topicLastValue: CurrentLocationTopicPayload = { url: appBase, isFirst: true }
jest.mock('@onecx/integration-interface', () => ({
  CurrentLocationTopic: class {
    subscribe(callback: (location: CurrentLocationTopicPayload) => void) {
      mockSubscribeCalls += 1
      const listener = (location: CurrentLocationTopicPayload) =>
        callback(mockRawTopicPayloads ? location : toShellPayload(location))
      mockLocationListeners.push(listener)
      listener(topicLastValue)
      return {
        unsubscribe: () => {
          const index = mockLocationListeners.indexOf(listener)
          if (index >= 0) mockLocationListeners.splice(index, 1)
        },
      }
    }

    publish(location: CurrentLocationTopicPayload) {
      topicLastValue = location
      mockPublishedLocations.push(toAbsolutePayload(location))
      if (mockDeferEchoes) {
        mockDeferredEchoes.push(toAbsolutePayload(location))
      } else {
        mockLocationListeners.slice().forEach((listener) => listener(location))
      }
      return shouldPublishReject ? Promise.reject(new Error('publish failed')) : Promise.resolve()
    }

    destroy = jest.fn()
  },
}))

let mockConfig: Record<string, string> | null = null
jest.mock('@onecx/react-integration-interface', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  // Like the real context: the default value is an empty object, not undefined.
  const AppStateContext = React.createContext({})
  return {
    AppStateContext,
    useAppState: () => React.useContext(AppStateContext),
    useConfiguration: () => ({ config: mockConfig }),
    useTopic: (_valueTopic: unknown, TopicClass: new () => unknown) => {
      const [topic] = React.useState(() => new TopicClass())
      return topic
    },
  }
})
const { AppStateContext } = jest.requireMock<{ AppStateContext: React.Context<object> }>(
  '@onecx/react-integration-interface'
)

let mockRawTopicPayloads = false

jest.mock('../utils/logger.utils', () => ({
  createLogger: () => ({ error: loggerError, warn: loggerWarn, debug: loggerDebug }),
}))

const RouterContent = () => {
  const location = useLocation()
  const navigate = useNavigate()

  return createElement(
    Fragment,
    null,
    createElement('output', { 'data-testid': 'location' }, location.pathname, location.search, location.hash),
    createElement(
      'button',
      { onClick: () => navigate(`${appBase}/subpage/record-1?tab=details#summary`) },
      'Navigate in React'
    ),
    createElement('button', { onClick: () => navigate(appBase) }, 'Navigate to root in React'),
    createElement(
      'button',
      { onClick: () => navigate(`${appBase}/subpage/record-1`, { state: { from: 'list' } }) },
      'Navigate with state in React'
    ),
    createElement('button', { onClick: () => navigate('/elsewhere/page') }, 'Navigate outside in React'),
    createElement(
      Routes,
      null,
      createElement(Route, { path: appBase, element: createElement('div', null, 'Root page') }),
      createElement(Route, { path: `${appBase}/subpage/:id`, element: createElement('div', null, 'Subpage') })
    )
  )
}

const SyncedUrlReader = () => {
  const syncedLocation = useContext(SyncedLocationContext)
  return createElement('output', { 'data-testid': 'synced-url' }, syncedLocation?.url ?? '')
}

const renderRouter = () => render(createElement(SyncedRouterProvider, null, createElement(RouterContent)))
const renderRouterWithSyncedReader = () =>
  render(createElement(SyncedRouterProvider, null, createElement(RouterContent), createElement(SyncedUrlReader)))

const publishLocation = (payload: CurrentLocationTopicPayload) => {
  act(() => {
    if (payload.url) window.history.pushState({}, '', payload.url)
    topicLastValue = payload
    mockLocationListeners.slice().forEach((listener) => listener(payload))
  })
}

const mockShellPublishedLocations: CurrentLocationTopicPayload[] = []
/**
 * Installs a history patch that behaves like the shell's (onecx-shell-ui `app.module.ts`): it reads
 * `isRouterSync`, deletes it from the data before writing the entry, and publishes the URL unless the
 * call was a sync or React Router's initial `replaceState`. Install it before rendering, unmount the routers before calling the returned restore.
 * With `mockDeferEchoes` its announcements are kept in `mockDeferredEchoes` until `deliverDeferredEchoes()`.
 */
const installShellHistoryPatch = () => {
  const nativePushState = window.history.pushState
  const nativeReplaceState = window.history.replaceState
  const patch =
    (write: History['pushState']) =>
    (data: Record<string, unknown> | null, unused: string, url?: string | URL | null) => {
      const isRouterSync = data?.isRouterSync
      if (data && 'isRouterSync' in data) delete data.isRouterSync
      write.call(window.history, data, unused, url)
      // The shell does not propagate React Router's initial replaceState (`idx: 0`, no URL).
      const isReactRouterInitialization = data?.idx === 0 && url === undefined
      if (!isRouterSync && !isReactRouterInitialization) {
        const payload = { url: url?.toString(), isFirst: false }
        mockShellPublishedLocations.push(payload)
        if (mockDeferEchoes) mockDeferredEchoes.push(payload)
        else mockLocationListeners.slice().forEach((listener) => listener(payload))
      }
    }
  window.history.pushState = patch(nativePushState) as History['pushState']
  window.history.replaceState = patch(nativeReplaceState) as History['replaceState']
  return () => {
    window.history.pushState = nativePushState
    window.history.replaceState = nativeReplaceState
  }
}

const deliverDeferredEchoes = () => {
  act(() => {
    mockDeferredEchoes.splice(0).forEach((payload) => {
      mockLocationListeners.slice().forEach((listener) => listener(payload))
    })
  })
}

describe('SyncedRouterProvider', () => {
  beforeEach(() => {
    mockLocationListeners.length = 0
    mockPublishedLocations.length = 0
    mockShellPublishedLocations.length = 0
    mockSubscribeCalls = 0
    shouldPublishReject = false
    mockDeferEchoes = false
    mockDeferredEchoes.length = 0
    topicLastValue = { url: appBase, isFirst: true }
    loggerError.mockClear()
    loggerWarn.mockClear()
    loggerDebug.mockClear()
    mockRawTopicPayloads = false
    mockConfig = null
    document.querySelector('base')?.remove()
    const base = document.createElement('base')
    base.setAttribute('href', '/app/')
    document.head.append(base)
    window.history.replaceState({}, '', appBase)
  })

  it('does not patch global history when importing the context module', () => {
    expect(window.history.pushState).toBe(historyMethodsBeforeContextImport.pushState)
    expect(window.history.replaceState).toBe(historyMethodsBeforeContextImport.replaceState)
  })

  it('does not patch global history while mounted', () => {
    const { unmount } = renderRouter()

    expect(window.history.pushState).toBe(historyMethodsBeforeContextImport.pushState)
    expect(window.history.replaceState).toBe(historyMethodsBeforeContextImport.replaceState)
    unmount()
  })

  it('follows a shell navigation without writing a history entry', async () => {
    renderRouter()
    await waitFor(() => expect(mockLocationListeners).toHaveLength(1))
    window.history.pushState({ navigationId: 2 }, '', `${appBase}/subpage/record-1`)
    const pushStateSpy = jest.spyOn(window.history, 'pushState')
    const replaceStateSpy = jest.spyOn(window.history, 'replaceState')

    act(() => {
      mockLocationListeners[0]({ url: 'app/sample-app/subpage/record-1', isFirst: false })
    })

    expect(await screen.findByText('Subpage')).toBeTruthy()
    expect(window.history.state).toEqual({ navigationId: 2 })
    expect(pushStateSpy).not.toHaveBeenCalled()
    expect(replaceStateSpy).not.toHaveBeenCalled()
    expect(mockPublishedLocations).toEqual([])
    pushStateSpy.mockRestore()
    replaceStateSpy.mockRestore()
  })

  it('keeps the history entry of another synced router on the same page', async () => {
    const Widget = () => {
      const location = useLocation()
      return createElement('output', { 'data-testid': 'widget-location' }, location.pathname)
    }
    const restoreShellPatch = installShellHistoryPatch()
    const { unmount } = render(
      createElement(
        Fragment,
        null,
        createElement(SyncedRouterProvider, null, createElement(RouterContent)),
        createElement(SyncedRouterProvider, null, createElement(Widget))
      )
    )
    try {
      await waitFor(() => expect(mockLocationListeners).toHaveLength(2))
      const replaceStateSpy = jest.spyOn(window.history, 'replaceState')

      fireEvent.click(screen.getByText('Navigate with state in React'))
      expect(await screen.findByText('Subpage')).toBeTruthy()
      const appEntry = window.history.state
      await waitFor(() => expect(screen.getByTestId('widget-location').textContent).toBe(`${appBase}/subpage/record-1`))

      expect(appEntry).toEqual({ usr: { from: 'list' }, key: expect.any(String), idx: 1 })
      expect(window.history.state).toBe(appEntry)
      expect(replaceStateSpy).not.toHaveBeenCalled()
      expect(mockShellPublishedLocations.map((location) => location.url)).toEqual(['/app/sample-app/subpage/record-1'])
      expect(mockPublishedLocations).toEqual([])
      replaceStateSpy.mockRestore()
    } finally {
      unmount()
      restoreShellPatch()
    }
  })

  it('updates the React route when the shell navigates to a subpage', async () => {
    renderRouter()

    await waitFor(() => expect(mockLocationListeners).toHaveLength(1))
    publishLocation({ url: `${appBase}/subpage/record-1?tab=details#summary`, isFirst: false })

    expect(await screen.findByText('Subpage')).toBeTruthy()
    expect(screen.getByTestId('location').textContent).toBe(`${appBase}/subpage/record-1?tab=details#summary`)
    expect(mockPublishedLocations).toEqual([])
  })

  it('handles consecutive shell navigations between subpages and back to the root', async () => {
    renderRouter()

    await waitFor(() => expect(mockLocationListeners).toHaveLength(1))
    publishLocation({ url: `${appBase}/subpage/record-1`, isFirst: false })
    expect(await screen.findByText('Subpage')).toBeTruthy()

    publishLocation({ url: `${appBase}/subpage/record-2`, isFirst: false })
    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe(`${appBase}/subpage/record-2`))

    publishLocation({ url: appBase, isFirst: false })
    expect(await screen.findByText('Root page')).toBeTruthy()
    expect(screen.getByTestId('location').textContent).toBe(appBase)
  })

  it('follows duplicate shell events once without writing history', async () => {
    renderRouter()

    await waitFor(() => expect(mockLocationListeners).toHaveLength(1))
    const targetUrl = `${appBase}/subpage/record-1`
    const replaceStateSpy = jest.spyOn(window.history, 'replaceState')

    act(() => {
      window.history.pushState({}, '', targetUrl)
      mockLocationListeners[0]({ url: targetUrl, isFirst: false })
      mockLocationListeners[0]({ url: targetUrl, isFirst: false })
    })

    expect(await screen.findByText('Subpage')).toBeTruthy()
    expect(replaceStateSpy).not.toHaveBeenCalled()
    replaceStateSpy.mockRestore()
  })

  it('ignores shell locations outside the deployment base path', async () => {
    renderRouter()

    await waitFor(() => expect(mockLocationListeners).toHaveLength(1))
    publishLocation({ url: '/elsewhere/page', isFirst: false })

    expect(screen.getByTestId('location').textContent).toBe(appBase)
    expect(screen.getByText('Root page')).toBeTruthy()
  })

  it('ignores topic events with an undefined URL', async () => {
    renderRouter()

    await waitFor(() => expect(mockLocationListeners).toHaveLength(1))
    publishLocation({ url: undefined, isFirst: false })

    expect(screen.getByTestId('location').textContent).toBe(appBase)
    expect(screen.getByText('Root page')).toBeTruthy()
  })

  it('ignores topic events that match the current React Router location', async () => {
    renderRouter()

    await waitFor(() => expect(mockLocationListeners).toHaveLength(1))
    const replaceStateSpy = jest.spyOn(window.history, 'replaceState')
    publishLocation({ url: appBase, isFirst: false })

    expect(screen.getByTestId('location').textContent).toBe(appBase)
    expect(replaceStateSpy).not.toHaveBeenCalled()
    replaceStateSpy.mockRestore()
  })

  it('navigates in React after following a shell URL that the browser normalizes', async () => {
    renderRouter()

    await waitFor(() => expect(mockLocationListeners).toHaveLength(1))
    publishLocation({ url: `${appBase}/subpage/record one?#`, isFirst: false })
    expect(await screen.findByText('Subpage')).toBeTruthy()

    fireEvent.click(screen.getByText('Navigate in React'))

    await waitFor(() =>
      expect(screen.getByTestId('location').textContent).toBe(`${appBase}/subpage/record-1?tab=details#summary`)
    )
    expect(mockPublishedLocations).toEqual([])
  })

  it('leaves announcing an own React navigation to the shell history patch', async () => {
    const restoreShellPatch = installShellHistoryPatch()
    const { unmount } = renderRouter()
    try {
      await waitFor(() => expect(mockLocationListeners).toHaveLength(1))
      fireEvent.click(screen.getByText('Navigate in React'))

      await waitFor(() =>
        expect(screen.getByTestId('location').textContent).toBe(`${appBase}/subpage/record-1?tab=details#summary`)
      )
      expect(mockShellPublishedLocations.map((location) => location.url)).toEqual([
        `${appBase}/subpage/record-1?tab=details#summary`,
      ])
      expect(mockPublishedLocations).toEqual([])
    } finally {
      unmount()
      restoreShellPatch()
    }
  })

  it('logs an error when publishing a back/forward traversal fails', async () => {
    renderRouter()
    fireEvent.click(screen.getByText('Navigate in React'))
    await waitFor(() =>
      expect(screen.getByTestId('location').textContent).toBe(`${appBase}/subpage/record-1?tab=details#summary`)
    )
    shouldPublishReject = true

    act(() => window.history.back())

    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe(appBase))
    await waitFor(() => expect(loggerError).toHaveBeenCalled())
  })

  it('normalizes a base href without a trailing slash', async () => {
    document.querySelector('base')?.remove()
    const base = document.createElement('base')
    base.setAttribute('href', '/app')
    document.head.append(base)
    window.history.replaceState({}, '', appBase)

    renderRouter()

    await waitFor(() => expect(mockLocationListeners).toHaveLength(1))
    publishLocation({ url: `${appBase}/subpage/record-1`, isFirst: false })

    expect(await screen.findByText('Subpage')).toBeTruthy()
  })

  it('falls back to root base when the base element is missing', async () => {
    document.querySelector('base')?.remove()
    window.history.replaceState({}, '', appBase)

    renderRouter()

    await waitFor(() => expect(mockLocationListeners).toHaveLength(1))
    act(() => {
      window.history.pushState({}, '', `${appBase}/subpage/record-1`)
      mockLocationListeners[0]({ url: 'app/sample-app/subpage/record-1', isFirst: false })
    })

    expect(await screen.findByText('Subpage')).toBeTruthy()
  })

  it('does not publish a traversal to a URL outside the deployment path', async () => {
    renderRouter()

    await waitFor(() => expect(mockLocationListeners).toHaveLength(1))
    fireEvent.click(screen.getByText('Navigate outside in React'))
    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/elsewhere/page'))
    fireEvent.click(screen.getByText('Navigate to root in React'))
    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe(appBase))
    expect(loggerWarn).not.toHaveBeenCalled()

    act(() => window.history.back())

    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/elsewhere/page'))
    expect(loggerWarn).toHaveBeenCalledWith('not published, URL is outside the deployment path:', '/elsewhere/page')
    expect(mockPublishedLocations).toEqual([])
  })

  it('follows window.location after the current task and does not publish it back', () => {
    jest.useFakeTimers()
    mockRawTopicPayloads = true
    try {
      renderRouter()
      expect(mockLocationListeners).toHaveLength(1)
      act(() => {
        window.history.pushState({}, '', '/app/sample-app/subpage/record-1')
        mockLocationListeners[0]({ url: '/app/sample-app/subpage/record-1', isFirst: false })
      })
      expect(screen.getByTestId('location').textContent).toBe(appBase)
      act(() => {
        jest.advanceTimersByTime(0)
      })

      expect(screen.getByTestId('location').textContent).toBe(`${appBase}/subpage/record-1`)
      expect(mockPublishedLocations).toEqual([])
    } finally {
      mockRawTopicPayloads = false
      jest.useRealTimers()
    }
  })

  it('reads window.location once for topic events delivered in the same task', () => {
    jest.useFakeTimers()
    try {
      renderRouter()
      act(() => {
        window.history.pushState({}, '', `${appBase}/subpage/record-1`)
        mockLocationListeners[0]({ url: 'app/sample-app/subpage/record-1', isFirst: false })
        mockLocationListeners[0]({ url: 'app/sample-app/subpage/record-1', isFirst: false })
        mockLocationListeners[0]({ url: 'app/sample-app/subpage/record-1', isFirst: false })
      })
      expect(jest.getTimerCount()).toBe(1)

      act(() => {
        jest.advanceTimersByTime(0)
      })
      expect(screen.getByTestId('location').textContent).toBe(`${appBase}/subpage/record-1`)

      act(() => {
        window.history.pushState({}, '', `${appBase}/subpage/record-2`)
        mockLocationListeners[0]({ url: 'app/sample-app/subpage/record-2', isFirst: false })
      })
      expect(jest.getTimerCount()).toBe(1)
      act(() => {
        jest.advanceTimersByTime(0)
      })
      expect(screen.getByTestId('location').textContent).toBe(`${appBase}/subpage/record-2`)
    } finally {
      jest.useRealTimers()
    }
  })

  it('does not apply a deferred browser location after the router unmounted', () => {
    jest.useFakeTimers()
    mockRawTopicPayloads = true
    try {
      const { unmount } = renderRouter()
      act(() => {
        window.history.pushState({}, '', '/app/sample-app/subpage/record-1')
        mockLocationListeners[0]({ url: '/app/sample-app/subpage/record-1', isFirst: false })
      })
      unmount()
      act(() => {
        jest.advanceTimersByTime(0)
      })

      expect(window.location.pathname).toBe('/app/sample-app/subpage/record-1')
      expect(loggerWarn).not.toHaveBeenCalled()
      expect(mockPublishedLocations).toEqual([])
    } finally {
      mockRawTopicPayloads = false
      jest.useRealTimers()
    }
  })

  it('ignores a topic event while window.location matches the router', () => {
    jest.useFakeTimers()
    mockRawTopicPayloads = true
    try {
      renderRouter()
      act(() => {
        mockLocationListeners[0]({ url: '/app/sample-app/subpage/record-1', isFirst: false })
      })
      act(() => {
        jest.advanceTimersByTime(0)
      })

      expect(screen.getByTestId('location').textContent).toBe(appBase)
      expect(mockPublishedLocations).toEqual([])
    } finally {
      mockRawTopicPayloads = false
      jest.useRealTimers()
    }
  })

  it('ignores a browser location outside the deployment path', () => {
    jest.useFakeTimers()
    mockRawTopicPayloads = true
    try {
      renderRouter()
      act(() => {
        window.history.pushState({}, '', '/elsewhere/page')
        mockLocationListeners[0]({ url: '/elsewhere/page', isFirst: false })
      })
      act(() => {
        jest.advanceTimersByTime(0)
      })

      expect(screen.getByTestId('location').textContent).toBe(appBase)
      expect(loggerWarn).toHaveBeenCalled()
    } finally {
      mockRawTopicPayloads = false
      jest.useRealTimers()
    }
  })

  it('ignores the payload URL when it differs from window.location', () => {
    jest.useFakeTimers()
    mockRawTopicPayloads = true
    try {
      renderRouter()
      act(() => {
        mockLocationListeners[0]({ url: '/app/sample-app/subpage/record-1', isFirst: false })
      })
      act(() => {
        jest.advanceTimersByTime(0)
      })

      expect(window.location.pathname).toBe(appBase)
      expect(screen.getByTestId('location').textContent).toBe(appBase)
      expect(mockPublishedLocations).toEqual([])
    } finally {
      mockRawTopicPayloads = false
      jest.useRealTimers()
    }
  })

  it('follows window.location when the payload URL points to a different location', () => {
    jest.useFakeTimers()
    mockRawTopicPayloads = true
    try {
      renderRouter()
      act(() => {
        window.history.pushState({}, '', '/app/sample-app/subpage/record-1')
        mockLocationListeners[0]({ url: '/app/sample-app/subpage/other', isFirst: false })
      })
      act(() => {
        jest.advanceTimersByTime(0)
      })

      expect(screen.getByTestId('location').textContent).toBe(`${appBase}/subpage/record-1`)
      expect(mockPublishedLocations).toEqual([])
    } finally {
      mockRawTopicPayloads = false
      jest.useRealTimers()
    }
  })

  it('ignores empty topic URLs', async () => {
    renderRouter()

    await waitFor(() => expect(mockLocationListeners).toHaveLength(1))
    publishLocation({ url: '', isFirst: false })

    expect(screen.getByTestId('location').textContent).toBe(appBase)
    expect(screen.getByText('Root page')).toBeTruthy()
  })

  it('does not throw when history state is not an object', () => {
    const { unmount } = renderRouter()

    expect(() => {
      act(() => {
        window.history.pushState(null, '', '/some-url')
      })
    }).not.toThrow()

    unmount()
  })

  it('updates SyncedLocationContext after shell-driven navigation', async () => {
    renderRouterWithSyncedReader()

    await waitFor(() => expect(mockLocationListeners).toHaveLength(1))
    publishLocation({ url: `${appBase}/subpage/record-1`, isFirst: false })

    expect(await screen.findByText('Subpage')).toBeTruthy()
    expect(screen.getByTestId('synced-url').textContent).toBe(`${appBase}/subpage/record-1`)
  })

  it('keeps an internal React route when the topic replays its last value on re-subscription', async () => {
    const { unmount } = renderRouter()

    await waitFor(() => expect(mockLocationListeners).toHaveLength(1))
    fireEvent.click(screen.getByText('Navigate in React'))
    await waitFor(() =>
      expect(screen.getByTestId('location').textContent).toBe(`${appBase}/subpage/record-1?tab=details#summary`)
    )
    expect(mockSubscribeCalls).toBe(1)
    expect(mockLocationListeners).toHaveLength(1)

    unmount()
    renderRouter()

    await waitFor(() => expect(mockLocationListeners).toHaveLength(1))
    expect(mockSubscribeCalls).toBe(2)
    expect(screen.getByTestId('location').textContent).toBe(`${appBase}/subpage/record-1?tab=details#summary`)
    expect(screen.getByText('Subpage')).toBeTruthy()
  })

  it('updates the React route on browser back and forward events', async () => {
    renderRouter()

    fireEvent.click(screen.getByText('Navigate in React'))

    await waitFor(() =>
      expect(screen.getByTestId('location').textContent).toBe(`${appBase}/subpage/record-1?tab=details#summary`)
    )

    act(() => window.history.back())
    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe(appBase))
    expect(await screen.findByText('Root page')).toBeTruthy()

    act(() => window.history.forward())
    await waitFor(() =>
      expect(screen.getByTestId('location').textContent).toBe(`${appBase}/subpage/record-1?tab=details#summary`)
    )
    expect(await screen.findByText('Subpage')).toBeTruthy()
  })
  it('does not navigate on the initial topic replay', async () => {
    topicLastValue = { url: `${appBase}/subpage/record-1`, isFirst: true }
    window.history.replaceState({}, '', appBase)

    renderRouter()

    await waitFor(() => expect(mockLocationListeners).toHaveLength(1))
    expect(screen.getByTestId('location').textContent).toBe(appBase)
    expect(mockPublishedLocations).toEqual([])
  })

  it('exposes pathname-only url via SyncedLocationContext', async () => {
    renderRouterWithSyncedReader()

    await waitFor(() => expect(mockLocationListeners).toHaveLength(1))
    fireEvent.click(screen.getByText('Navigate in React'))

    await waitFor(() =>
      expect(screen.getByTestId('location').textContent).toBe(`${appBase}/subpage/record-1?tab=details#summary`)
    )
    expect(screen.getByTestId('synced-url').textContent).toBe(`${appBase}/subpage/record-1`)
  })

  it('applies the latest of two different shell URLs delivered before a render', async () => {
    renderRouter()

    await waitFor(() => expect(mockLocationListeners).toHaveLength(1))
    act(() => {
      window.history.pushState({}, '', `${appBase}/subpage/record-1`)
      mockLocationListeners[0]({ url: `${appBase}/subpage/record-1`, isFirst: false })
      window.history.pushState({}, '', `${appBase}/subpage/record-2`)
      mockLocationListeners[0]({ url: `${appBase}/subpage/record-2`, isFirst: false })
    })

    expect(await screen.findByText('Subpage')).toBeTruthy()
    expect(screen.getByTestId('location').textContent).toBe(`${appBase}/subpage/record-2`)
    expect(window.location.pathname).toBe(`${appBase}/subpage/record-2`)
  })

  it('ignores late shell announcements of its own navigations because the browser location matches the router', async () => {
    const restoreShellPatch = installShellHistoryPatch()
    const { unmount } = renderRouter()
    try {
      await waitFor(() => expect(mockLocationListeners).toHaveLength(1))
      mockDeferEchoes = true
      fireEvent.click(screen.getByText('Navigate in React'))
      fireEvent.click(screen.getByText('Navigate to root in React'))

      expect(screen.getByTestId('location').textContent).toBe(appBase)
      expect(mockDeferredEchoes.map((location) => location.url)).toEqual([
        `${appBase}/subpage/record-1?tab=details#summary`,
        appBase,
      ])

      const replaceStateSpy = jest.spyOn(window.history, 'replaceState')
      deliverDeferredEchoes()

      expect(screen.getByTestId('location').textContent).toBe(appBase)
      expect(screen.getByText('Root page')).toBeTruthy()
      expect(window.location.pathname).toBe(appBase)
      expect(replaceStateSpy).not.toHaveBeenCalled()
      replaceStateSpy.mockRestore()
    } finally {
      unmount()
      restoreShellPatch()
    }
  })

  it('ignores the shell announcement of the latest of many quick internal navigations', async () => {
    const restoreShellPatch = installShellHistoryPatch()
    const { unmount } = renderRouter()
    try {
      await waitFor(() => expect(mockLocationListeners).toHaveLength(1))
      mockDeferEchoes = true
      for (let i = 0; i < 11; i++) {
        fireEvent.click(screen.getByText(i % 2 === 0 ? 'Navigate in React' : 'Navigate to root in React'))
      }
      const newest = mockDeferredEchoes[mockDeferredEchoes.length - 1]
      mockDeferredEchoes.length = 0
      mockDeferEchoes = false

      const replaceStateSpy = jest.spyOn(window.history, 'replaceState')
      act(() => {
        mockLocationListeners.slice().forEach((listener) => listener(newest))
      })

      expect(screen.getByTestId('location').textContent).toBe(newest.url)
      expect(replaceStateSpy).not.toHaveBeenCalled()
      replaceStateSpy.mockRestore()
    } finally {
      unmount()
      restoreShellPatch()
    }
  })

  it('applies a shell event after an earlier publish failed', async () => {
    renderRouter()

    await waitFor(() => expect(mockLocationListeners).toHaveLength(1))
    fireEvent.click(screen.getByText('Navigate in React'))
    await waitFor(() => expect(screen.getByText('Subpage')).toBeTruthy())
    mockDeferEchoes = true
    shouldPublishReject = true
    act(() => window.history.back())
    await waitFor(() => expect(loggerError).toHaveBeenCalled())
    shouldPublishReject = false
    mockDeferredEchoes.length = 0
    mockDeferEchoes = false

    publishLocation({ url: `${appBase}/subpage/record-2`, isFirst: false })
    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe(`${appBase}/subpage/record-2`))

    publishLocation({ url: appBase, isFirst: false })
    expect(await screen.findByText('Root page')).toBeTruthy()

    publishLocation({ url: `${appBase}/subpage/record-1?tab=details#summary`, isFirst: false })
    expect(await screen.findByText('Subpage')).toBeTruthy()
  })

  it('ends on A when shell events arrive A -> B -> A before a render', async () => {
    renderRouter()

    await waitFor(() => expect(mockLocationListeners).toHaveLength(1))
    const first = `${appBase}/subpage/record-1`
    const second = `${appBase}/subpage/record-2`
    act(() => {
      window.history.pushState({}, '', first)
      mockLocationListeners[0]({ url: first, isFirst: false })
      window.history.pushState({}, '', second)
      mockLocationListeners[0]({ url: second, isFirst: false })
      window.history.pushState({}, '', first)
      mockLocationListeners[0]({ url: first, isFirst: false })
    })

    expect(await screen.findByText('Subpage')).toBeTruthy()
    expect(screen.getByTestId('location').textContent).toBe(first)
    expect(window.location.pathname).toBe(first)
  })

  it('follows a second shell navigation after the first one rendered', async () => {
    renderRouter()

    await waitFor(() => expect(mockLocationListeners).toHaveLength(1))
    const first = `${appBase}/subpage/record-1`
    const second = `${appBase}/subpage/record-2`
    act(() => {
      window.history.pushState({}, '', first)
      mockLocationListeners[0]({ url: first, isFirst: false })
    })
    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe(first))
    act(() => {
      window.history.pushState({}, '', second)
      mockLocationListeners[0]({ url: second, isFirst: false })
    })

    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe(second))
    expect(mockPublishedLocations).toEqual([])
  })

  it('follows a shell navigation back to a URL the router showed earlier', () => {
    jest.useFakeTimers()
    try {
      renderRouter()
      expect(mockLocationListeners).toHaveLength(1)
      fireEvent.click(screen.getByText('Navigate in React'))
      fireEvent.click(screen.getByText('Navigate to root in React'))
      act(() => {
        jest.advanceTimersByTime(5001)
      })

      publishLocation({ url: `${appBase}/subpage/record-1?tab=details#summary`, isFirst: false })
      act(() => {
        jest.advanceTimersByTime(0)
      })

      expect(screen.getByTestId('location').textContent).toBe(`${appBase}/subpage/record-1?tab=details#summary`)
    } finally {
      jest.useRealTimers()
    }
  })

  it('publishes back and forward traversal to an entry that the shell navigation created', async () => {
    renderRouter()

    await waitFor(() => expect(mockLocationListeners).toHaveLength(1))
    publishLocation({ url: `${appBase}/subpage/record-1`, isFirst: false })
    expect(await screen.findByText('Subpage')).toBeTruthy()
    fireEvent.click(screen.getByText('Navigate to root in React'))
    await waitFor(() => expect(screen.getByText('Root page')).toBeTruthy())
    mockPublishedLocations.length = 0

    act(() => window.history.back())
    await waitFor(() => expect(screen.getByText('Subpage')).toBeTruthy())

    await waitFor(() =>
      expect(mockPublishedLocations).toContainEqual({ url: '/app/sample-app/subpage/record-1', isFirst: false })
    )
  })

  it('publishes traversal to a shell entry after repeated shell navigations', async () => {
    renderRouter()

    await waitFor(() => expect(mockLocationListeners).toHaveLength(1))
    publishLocation({ url: `${appBase}/subpage/record-1`, isFirst: false })
    expect(await screen.findByText('Subpage')).toBeTruthy()
    fireEvent.click(screen.getByText('Navigate to root in React'))
    await waitFor(() => expect(screen.getByText('Root page')).toBeTruthy())
    for (let i = 0; i < 3; i++) {
      publishLocation({ url: `${appBase}/subpage/record-${i + 2}`, isFirst: false })
      await waitFor(() => expect(screen.getByTestId('location').textContent).toBe(`${appBase}/subpage/record-${i + 2}`))
    }
    mockPublishedLocations.length = 0

    act(() => window.history.go(-4))
    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe(`${appBase}/subpage/record-1`))
    await waitFor(() =>
      expect(mockPublishedLocations).toContainEqual({ url: '/app/sample-app/subpage/record-1', isFirst: false })
    )
  })

  it('does not publish a followed shell navigation back through a shell-like history patch', async () => {
    const restoreShellPatch = installShellHistoryPatch()
    const { unmount } = renderRouter()
    try {
      await waitFor(() => expect(mockLocationListeners).toHaveLength(1))
      act(() => {
        window.history.pushState({ navigationId: 2 }, '', `${appBase}/subpage/record-1`)
      })

      expect(await screen.findByText('Subpage')).toBeTruthy()
      expect(window.history.state?.isRouterSync).toBeUndefined()
      expect(mockShellPublishedLocations).toEqual([{ url: `${appBase}/subpage/record-1`, isFirst: false }])
      expect(mockPublishedLocations).toEqual([])
    } finally {
      unmount()
      restoreShellPatch()
    }
  })

  it('publishes a later traversal to a shell-driven entry through the shell patch', async () => {
    const restoreShellPatch = installShellHistoryPatch()
    const { unmount } = renderRouter()
    try {
      await waitFor(() => expect(mockLocationListeners).toHaveLength(1))
      act(() => {
        window.history.pushState({ navigationId: 2 }, '', `${appBase}/subpage/record-1`)
      })
      expect(await screen.findByText('Subpage')).toBeTruthy()
      fireEvent.click(screen.getByText('Navigate to root in React'))
      expect(await screen.findByText('Root page')).toBeTruthy()
      expect(mockPublishedLocations).toEqual([])

      act(() => window.history.back())
      expect(await screen.findByText('Subpage')).toBeTruthy()
      await waitFor(() =>
        expect(mockPublishedLocations.map((location) => location.url)).toEqual(['/app/sample-app/subpage/record-1'])
      )
    } finally {
      unmount()
      restoreShellPatch()
    }
  })

  it('keeps an own navigation and its state when an echo arrives before a lazy route commits', async () => {
    let releaseLazyPage = () => undefined as void
    let lazyPageReady = false
    const lazyPageLoaded = new Promise<void>((resolve) => {
      releaseLazyPage = () => {
        lazyPageReady = true
        resolve()
      }
    })
    const LazyPage = () => {
      if (!lazyPageReady) throw lazyPageLoaded
      return createElement('div', null, 'Lazy page')
    }
    const LazyContent = () => {
      const location = useLocation()
      const navigate = useNavigate()
      return createElement(
        Fragment,
        null,
        createElement('output', { 'data-testid': 'location' }, location.pathname),
        createElement('output', { 'data-testid': 'location-state' }, JSON.stringify(location.state)),
        createElement(
          'button',
          { onClick: () => navigate(`${appBase}/lazy`, { state: { from: 'list' } }) },
          'Open lazy page'
        ),
        createElement(
          Suspense,
          { fallback: 'Loading' },
          createElement(
            Routes,
            null,
            createElement(Route, { path: appBase, element: createElement('div', null, 'Root page') }),
            createElement(Route, { path: `${appBase}/lazy`, element: createElement(LazyPage) })
          )
        )
      )
    }
    const restoreShellPatch = installShellHistoryPatch()
    const { unmount } = render(createElement(SyncedRouterProvider, null, createElement(LazyContent)))
    try {
      await waitFor(() => expect(mockLocationListeners).toHaveLength(1))
      const replaceStateSpy = jest.spyOn(window.history, 'replaceState')

      // The shell patch publishes the push synchronously; the transition stays pending on the lazy route.
      fireEvent.click(screen.getByText('Open lazy page'))
      await act(() => new Promise((resolve) => setTimeout(resolve, 10)))
      expect(window.location.pathname).toBe(`${appBase}/lazy`)
      expect(screen.getByText('Root page')).toBeTruthy()

      await act(async () => releaseLazyPage())
      expect(await screen.findByText('Lazy page')).toBeTruthy()
      expect(screen.getByTestId('location-state').textContent).toBe(JSON.stringify({ from: 'list' }))
      expect(replaceStateSpy).not.toHaveBeenCalled()
      expect(mockShellPublishedLocations.map((location) => location.url)).toEqual([`${appBase}/lazy`])
      replaceStateSpy.mockRestore()
    } finally {
      unmount()
      restoreShellPatch()
    }
  })

  it('publishes traversal to a shell entry after the router remounted', async () => {
    const first = renderRouter()

    await waitFor(() => expect(mockLocationListeners).toHaveLength(1))
    publishLocation({ url: `${appBase}/subpage/record-1`, isFirst: false })
    expect(await screen.findByText('Subpage')).toBeTruthy()
    fireEvent.click(screen.getByText('Navigate to root in React'))
    await waitFor(() => expect(screen.getByText('Root page')).toBeTruthy())
    first.unmount()

    renderRouter()
    await waitFor(() => expect(mockLocationListeners).toHaveLength(1))
    mockPublishedLocations.length = 0

    act(() => window.history.back())
    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe(`${appBase}/subpage/record-1`))
    await waitFor(() =>
      expect(mockPublishedLocations).toContainEqual({ url: '/app/sample-app/subpage/record-1', isFirst: false })
    )
  })

  it('publishes each repeated traversal to the same shell entry', async () => {
    renderRouter()

    await waitFor(() => expect(mockLocationListeners).toHaveLength(1))
    publishLocation({ url: `${appBase}/subpage/record-1`, isFirst: false })
    expect(await screen.findByText('Subpage')).toBeTruthy()
    fireEvent.click(screen.getByText('Navigate to root in React'))
    await waitFor(() => expect(screen.getByText('Root page')).toBeTruthy())
    mockPublishedLocations.length = 0

    for (let round = 0; round < 2; round++) {
      act(() => window.history.back())
      await waitFor(() => expect(screen.getByTestId('location').textContent).toBe(`${appBase}/subpage/record-1`))
      act(() => window.history.forward())
      await waitFor(() => expect(screen.getByText('Root page')).toBeTruthy())
    }

    expect(mockPublishedLocations.map((p) => p.url)).toEqual([
      '/app/sample-app/subpage/record-1',
      appBase,
      '/app/sample-app/subpage/record-1',
      appBase,
    ])
  })

  it('follows shell navigations after the announcements of its own navigations were delivered', async () => {
    const restoreShellPatch = installShellHistoryPatch()
    const { unmount } = renderRouter()
    try {
      await waitFor(() => expect(mockLocationListeners).toHaveLength(1))
      mockDeferEchoes = true
      fireEvent.click(screen.getByText('Navigate in React'))
      deliverDeferredEchoes()
      mockDeferEchoes = false

      publishLocation({ url: appBase, isFirst: false })
      expect(await screen.findByText('Root page')).toBeTruthy()

      publishLocation({ url: `${appBase}/subpage/record-1?tab=details#summary`, isFirst: false })
      expect(await screen.findByText('Subpage')).toBeTruthy()
      expect(screen.getByTestId('location').textContent).toBe(`${appBase}/subpage/record-1?tab=details#summary`)
    } finally {
      unmount()
      restoreShellPatch()
    }
  })
  describe('app base', () => {
    const toMfe = (baseHref: string): MfeInfo => ({
      baseHref,
      mountPath: '',
      remoteBaseUrl: '',
      shellName: 'portal',
      appId: 'sample-app',
      productName: 'sample',
    })
    const AppBaseReader = () => {
      const { appBasePath } = useSyncedNavigation()
      return createElement('output', { 'data-testid': 'app-base' }, appBasePath ?? 'unknown')
    }
    const renderEntrypoint = (
      appState: { currentMfe$?: ReplaySubject<MfeInfo> },
      entrypoint: 'app' | 'remote' | undefined,
      ...children: ReturnType<typeof createElement>[]
    ) =>
      render(
        createElement(
          AppStateContext.Provider,
          { value: appState },
          createElement(SyncedRouterProvider, {
            entrypoint,
            children: createElement(
              Fragment,
              null,
              createElement(RouterContent),
              createElement(AppBaseReader),
              ...children
            ),
          })
        )
      )

    it('does not render an App before the first currentMfe is known', () => {
      const currentMfe$ = new ReplaySubject<MfeInfo>(1)
      renderEntrypoint({ currentMfe$ }, 'app')

      expect(screen.queryByTestId('location')).toBeNull()
      expect(currentMfe$.observed).toBe(true)

      act(() => currentMfe$.next(toMfe('/sample-app/')))

      expect(screen.getByTestId('app-base').textContent).toBe('/app/sample-app')
      expect(screen.getByText('Root page')).toBeTruthy()
    })

    it.each([
      ['sample-app', '/app/sample-app'],
      ['/sample-app/', '/app/sample-app'],
      ['//sample-app//', '/app/sample-app'],
      ['/sample-app/$', '/app/sample-app'],
      ['/app/sample-app/', '/app/sample-app'],
      ['/app/sample-app$', '/app/sample-app'],
      ['/application/x', '/app/application/x'],
      ['/', '/app'],
    ])('resolves the base href %s to the app base %s', (baseHref, expected) => {
      const currentMfe$ = new ReplaySubject<MfeInfo>(1)
      currentMfe$.next(toMfe(baseHref))
      renderEntrypoint({ currentMfe$ }, 'app')

      expect(screen.getByTestId('app-base').textContent).toBe(expected)
    })

    it('resolves the app base under a root deployment path', () => {
      document.querySelector('base')?.remove()
      const currentMfe$ = new ReplaySubject<MfeInfo>(1)
      currentMfe$.next(toMfe('sample-app/'))
      renderEntrypoint({ currentMfe$ }, 'app')

      expect(screen.getByTestId('app-base').textContent).toBe('/sample-app')
    })

    it('renders an App at once when there is no app state', () => {
      renderEntrypoint({}, 'app')

      expect(screen.getByText('Root page')).toBeTruthy()
      expect(screen.getByTestId('app-base').textContent).toBe('unknown')
    })

    it.each(['remote', undefined] as const)('does not wait for currentMfe with the %s entrypoint', (entrypoint) => {
      const currentMfe$ = new ReplaySubject<MfeInfo>(1)
      renderEntrypoint({ currentMfe$ }, entrypoint)

      expect(screen.getByText('Root page')).toBeTruthy()
      expect(screen.getByTestId('app-base').textContent).toBe('unknown')
      expect(currentMfe$.observed).toBe(false)
    })

    it('warns once when the App is still waiting for currentMfe after 5 seconds', () => {
      jest.useFakeTimers()
      try {
        const currentMfe$ = new ReplaySubject<MfeInfo>(1)
        renderEntrypoint({ currentMfe$ }, 'app')
        act(() => {
          jest.advanceTimersByTime(4999)
        })
        expect(loggerWarn).not.toHaveBeenCalled()
        act(() => {
          jest.advanceTimersByTime(1)
        })
        expect(loggerWarn).toHaveBeenCalledTimes(1)
        expect(loggerWarn).toHaveBeenCalledWith(
          'currentMfe is still unknown after 5000 ms, the app is not rendered yet'
        )

        act(() => currentMfe$.next(toMfe('/sample-app/')))
        act(() => {
          jest.advanceTimersByTime(10000)
        })
        expect(loggerWarn).toHaveBeenCalledTimes(1)
        expect(screen.getByText('Root page')).toBeTruthy()
      } finally {
        jest.useRealTimers()
      }
    })

    it('does not warn when currentMfe arrives in time or the App unmounts', () => {
      jest.useFakeTimers()
      try {
        const currentMfe$ = new ReplaySubject<MfeInfo>(1)
        const first = renderEntrypoint({ currentMfe$ }, 'app')
        act(() => currentMfe$.next(toMfe('/sample-app/')))
        first.unmount()
        renderEntrypoint({ currentMfe$: new ReplaySubject<MfeInfo>(1) }, 'app').unmount()
        act(() => {
          jest.advanceTimersByTime(10000)
        })

        expect(loggerWarn).not.toHaveBeenCalled()
      } finally {
        jest.useRealTimers()
      }
    })

    it('lets useAppHref return the resolved href on the first render of an App', async () => {
      mockConfig = { APP_BASE_HREF: '/app/' }
      const renderedHrefs: string[] = []
      const HrefReader = () => {
        renderedHrefs.push(useAppHref().href)
        return null
      }
      const currentMfe$ = new ReplaySubject<MfeInfo>(1)
      renderEntrypoint({ currentMfe$ }, 'app', createElement(HrefReader))

      act(() => currentMfe$.next(toMfe('/sample-app/')))
      // Let the hook's own topic read settle.
      await act(async () => undefined)

      expect(renderedHrefs[0]).toBe('/app/sample-app')
      expect(new Set(renderedHrefs)).toEqual(new Set(['/app/sample-app']))
    })

    describe('following the shell', () => {
      const renderResolved = (entrypoint: 'app' | 'remote') => {
        const currentMfe$ = new ReplaySubject<MfeInfo>(1)
        currentMfe$.next(toMfe('/sample-app/'))
        return renderEntrypoint({ currentMfe$ }, entrypoint)
      }

      it.each(['/app/other-app/page', `${appBase}-two/page`])(
        'keeps the last page of an App when the shell shows %s of another app',
        async (otherAppUrl) => {
          renderResolved('app')
          await waitFor(() => expect(mockLocationListeners).toHaveLength(1))

          publishLocation({ url: otherAppUrl, isFirst: false })

          await waitFor(() =>
            expect(loggerDebug).toHaveBeenCalledWith('ignored browser URL outside the app base:', otherAppUrl)
          )
          expect(screen.getByTestId('location').textContent).toBe(appBase)
          expect(screen.getByText('Root page')).toBeTruthy()
          expect(loggerWarn).not.toHaveBeenCalled()
          expect(mockPublishedLocations).toEqual([])
        }
      )

      it('follows the shell under its own base again after ignoring another app', async () => {
        renderResolved('app')
        await waitFor(() => expect(mockLocationListeners).toHaveLength(1))
        publishLocation({ url: `${appBase}/subpage/record-1`, isFirst: false })
        expect(await screen.findByText('Subpage')).toBeTruthy()

        publishLocation({ url: '/app/other-app/page', isFirst: false })
        await waitFor(() => expect(loggerDebug).toHaveBeenCalled())
        expect(screen.getByTestId('location').textContent).toBe(`${appBase}/subpage/record-1`)

        publishLocation({ url: appBase, isFirst: false })
        expect(await screen.findByText('Root page')).toBeTruthy()
      })

      it('keeps the last page of an App on back/forward to another app', async () => {
        window.history.replaceState({}, '', '/app/other-app/page')
        window.history.pushState({}, '', `${appBase}/subpage/record-1`)
        renderResolved('app')
        expect(await screen.findByText('Subpage')).toBeTruthy()

        act(() => window.history.back())
        await waitFor(() =>
          expect(loggerDebug).toHaveBeenCalledWith(
            'ignored back/forward to a URL outside the app base:',
            '/app/other-app/page'
          )
        )
        expect(screen.getByTestId('location').textContent).toBe(`${appBase}/subpage/record-1`)
        expect(mockPublishedLocations).toEqual([])

        act(() => window.history.forward())
        await waitFor(() => expect(window.location.pathname).toBe(`${appBase}/subpage/record-1`))
        // The App never left record-1, so coming back to it is not a change and is not published.
        expect(screen.getByTestId('location').textContent).toBe(`${appBase}/subpage/record-1`)
        expect(mockPublishedLocations).toEqual([])
        expect(screen.getByText('Subpage')).toBeTruthy()
      })

      it('lets a Remote Component follow URLs of every app', async () => {
        renderResolved('remote')
        await waitFor(() => expect(mockLocationListeners).toHaveLength(1))

        publishLocation({ url: '/app/other-app/page', isFirst: false })

        await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/app/other-app/page'))
        expect(loggerDebug).not.toHaveBeenCalled()
      })
    })

    it('converts between absolute and deployment-relative URLs', () => {
      let api: ReturnType<typeof useSyncedNavigation> | undefined
      const ApiReader = () => {
        api = useSyncedNavigation()
        return null
      }
      renderEntrypoint({}, undefined, createElement(ApiReader))

      expect(api?.entrypoint).toBeUndefined()
      expect(api?.toDeploymentRelativeUrl('/app/sample-app/x?y#z')).toBe('/sample-app/x?y#z')
      expect(api?.toDeploymentRelativeUrl('/elsewhere/page')).toBeUndefined()
      expect(api?.toAbsoluteUrl('/sample-app/x')).toBe('/app/sample-app/x')
      expect(api?.toAbsoluteUrl('sample-app/x')).toBe('/app/sample-app/x')
    })

    it('rejects useSyncedNavigation outside a SyncedRouterProvider', () => {
      const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined)
      try {
        expect(() => render(createElement(AppBaseReader))).toThrow(
          'useSyncedNavigation must be used within a SyncedRouterProvider'
        )
      } finally {
        consoleError.mockRestore()
      }
    })
  })

  describe('navigation guards and location changes', () => {
    const renderWithApi = () => {
      let navigator: Navigator | undefined
      let api: ReturnType<typeof useSyncedNavigation> | undefined
      const ApiReader = () => {
        navigator = useContext(UNSAFE_NavigationContext).navigator
        api = useSyncedNavigation()
        return null
      }
      const view = render(
        createElement(SyncedRouterProvider, null, createElement(RouterContent), createElement(ApiReader))
      )
      if (!navigator || !api) throw new Error('navigation API not rendered')
      return { ...view, navigator, api }
    }
    const deferred = <T>() => {
      let resolve: (value: T) => void = () => undefined
      let reject: (reason: unknown) => void = () => undefined
      const promise = new Promise<T>((res, rej) => {
        resolve = res
        reject = rej
      })
      return { promise, resolve, reject }
    }
    const flushGuards = () => act(async () => undefined)
    const subpage = `${appBase}/subpage/record-1`

    it('asks every guard with the requested location before writing history', async () => {
      const { navigator, api } = renderWithApi()
      const decision = deferred<boolean>()
      const guard = jest.fn((_request: SyncedNavigationRequest) => decision.promise)
      const otherGuard = jest.fn((_request: SyncedNavigationRequest) => true)
      api.registerNavigationGuard(guard)
      api.registerNavigationGuard(otherGuard)

      act(() => navigator.push(`${subpage}?tab=details#summary`, { from: 'list' }))

      expect(window.location.pathname).toBe(appBase)
      expect(guard).toHaveBeenCalledWith({
        action: 'push',
        from: expect.objectContaining({ pathname: appBase, search: '', hash: '' }),
        to: { pathname: subpage, search: '?tab=details', hash: '#summary', state: { from: 'list' }, key: '' },
      })
      expect(otherGuard).toHaveBeenCalledWith(guard.mock.calls[0][0])

      decision.resolve(true)
      await flushGuards()

      expect(window.location.pathname).toBe(subpage)
      expect(window.history.state).toEqual({ usr: { from: 'list' }, key: expect.any(String), idx: 1 })
      expect(await screen.findByText('Subpage')).toBeTruthy()
    })

    it('resolves the requested location like the browser and reports a replace', async () => {
      const { navigator, api } = renderWithApi()
      const guard = jest.fn(() => true)
      api.registerNavigationGuard(guard)

      act(() => navigator.replace({ pathname: `${appBase}/subpage/record one` }))
      await flushGuards()

      expect(guard).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'replace',
          to: { pathname: `${appBase}/subpage/record%20one`, search: '', hash: '', state: null, key: '' },
        })
      )
      expect(window.location.pathname).toBe(`${appBase}/subpage/record%20one`)
    })

    it('cancels the navigation when one guard refuses', async () => {
      const { navigator, api } = renderWithApi()
      api.registerNavigationGuard(() => true)
      api.registerNavigationGuard(() => Promise.resolve(false))
      const pushStateSpy = jest.spyOn(window.history, 'pushState')

      act(() => navigator.push(subpage))
      await flushGuards()

      expect(pushStateSpy).not.toHaveBeenCalled()
      expect(window.location.pathname).toBe(appBase)
      expect(screen.getByText('Root page')).toBeTruthy()
      pushStateSpy.mockRestore()
    })

    it('allows the navigation when guards throw or reject, and warns', async () => {
      const { navigator, api } = renderWithApi()
      api.registerNavigationGuard(() => {
        throw new Error('guard crashed')
      })
      api.registerNavigationGuard(() => Promise.reject(new Error('guard rejected')))

      act(() => navigator.push(subpage))
      await flushGuards()

      expect(window.location.pathname).toBe(subpage)
      expect(loggerWarn).toHaveBeenCalledTimes(2)
      expect(loggerWarn).toHaveBeenCalledWith('navigation guard failed, the navigation is allowed:', expect.any(Error))
    })

    it('drops a guarded navigation when a newer one starts', async () => {
      const { navigator, api } = renderWithApi()
      const decisions = [deferred<boolean>(), deferred<boolean>()]
      let call = 0
      api.registerNavigationGuard(() => decisions[call++].promise)

      act(() => navigator.push(subpage))
      act(() => navigator.push(`${appBase}/subpage/record-2`))
      decisions[1].resolve(true)
      await flushGuards()
      expect(window.location.pathname).toBe(`${appBase}/subpage/record-2`)

      decisions[0].resolve(true)
      await flushGuards()

      expect(window.location.pathname).toBe(`${appBase}/subpage/record-2`)
      expect(window.history.state.idx).toBe(1)
    })

    it('drops a guarded navigation when the user goes back meanwhile', async () => {
      const { navigator, api } = renderWithApi()
      act(() => navigator.push(subpage))
      const decision = deferred<boolean>()
      api.registerNavigationGuard(() => decision.promise)

      act(() => navigator.push(`${appBase}/subpage/record-2`))
      act(() => window.history.back())
      await waitFor(() => expect(screen.getByTestId('location').textContent).toBe(appBase))
      decision.resolve(true)
      await flushGuards()

      expect(window.location.pathname).toBe(appBase)
      expect(screen.getByText('Root page')).toBeTruthy()
    })

    it('drops a guarded navigation when the router follows the shell meanwhile', async () => {
      const { navigator, api } = renderWithApi()
      await waitFor(() => expect(mockLocationListeners).toHaveLength(1))
      const decision = deferred<boolean>()
      api.registerNavigationGuard(() => decision.promise)

      act(() => navigator.push(subpage))
      expect(window.location.pathname).toBe(appBase)
      publishLocation({ url: `${appBase}/subpage/record-2`, isFirst: false })
      await waitFor(() => expect(screen.getByTestId('location').textContent).toBe(`${appBase}/subpage/record-2`))
      decision.resolve(true)
      await flushGuards()

      expect(window.location.pathname).toBe(`${appBase}/subpage/record-2`)
    })

    it('navigates synchronously again once every guard is unregistered', () => {
      const { navigator, api } = renderWithApi()
      const guard = jest.fn(() => false)
      const unregister = api.registerNavigationGuard(guard)
      const unregisterAgain = api.registerNavigationGuard(guard)
      unregister()
      unregisterAgain()

      act(() => {
        navigator.push(subpage)
        expect(window.location.pathname).toBe(subpage)
      })
      expect(guard).not.toHaveBeenCalled()
    })

    it('logs an error when a guarded navigation cannot write its history state', async () => {
      const { navigator, api } = renderWithApi()
      api.registerNavigationGuard(() => true)
      const pushStateSpy = jest.spyOn(window.history, 'pushState').mockImplementation(() => {
        throw new DOMException('cannot clone', 'DataCloneError')
      })
      try {
        act(() => navigator.push(subpage, { fn: () => undefined }))
        await flushGuards()

        expect(loggerError).toHaveBeenCalledWith('navigation failed:', expect.any(DOMException))
        expect(screen.getByTestId('location').textContent).toBe(appBase)
      } finally {
        pushStateSpy.mockRestore()
      }
    })

    it('tells listeners synchronously about own navigations, traversals and shell follows', async () => {
      const { navigator, api } = renderWithApi()
      await waitFor(() => expect(mockLocationListeners).toHaveLength(1))
      const listener = jest.fn()
      const unsubscribe = api.subscribeLocationChanges(listener)

      act(() => {
        navigator.push(subpage, { from: 'list' })
        expect(listener).toHaveBeenCalledTimes(1)
      })
      expect(listener).toHaveBeenLastCalledWith({
        source: 'app',
        from: expect.objectContaining({ pathname: appBase }),
        to: expect.objectContaining({ pathname: subpage, state: { from: 'list' } }),
      })

      act(() => window.history.back())
      await waitFor(() => expect(listener).toHaveBeenCalledTimes(2))
      expect(listener).toHaveBeenLastCalledWith({
        source: 'browser',
        from: expect.objectContaining({ pathname: subpage }),
        to: expect.objectContaining({ pathname: appBase }),
      })

      publishLocation({ url: `${appBase}/subpage/record-2`, isFirst: false })
      await waitFor(() => expect(listener).toHaveBeenCalledTimes(3))
      expect(listener).toHaveBeenLastCalledWith({
        source: 'shell',
        from: expect.objectContaining({ pathname: appBase }),
        to: expect.objectContaining({ pathname: `${appBase}/subpage/record-2` }),
      })

      unsubscribe()
      act(() => navigator.push(subpage))
      expect(listener).toHaveBeenCalledTimes(3)
    })

    it('keeps notifying and navigating when a listener throws', async () => {
      const { navigator, api } = renderWithApi()
      api.subscribeLocationChanges(() => {
        throw new Error('listener crashed')
      })
      const listener = jest.fn()
      api.subscribeLocationChanges(listener)

      act(() => navigator.push(subpage))

      expect(loggerError).toHaveBeenCalledWith('location change listener failed:', expect.any(Error))
      expect(listener).toHaveBeenCalledTimes(1)
      expect(await screen.findByText('Subpage')).toBeTruthy()
    })
  })

  describe('navigator', () => {
    const renderWithNavigator = () => {
      let navigator: Navigator | undefined
      const NavigatorReader = () => {
        navigator = useContext(UNSAFE_NavigationContext).navigator
        return null
      }
      const view = render(
        createElement(SyncedRouterProvider, null, createElement(RouterContent), createElement(NavigatorReader))
      )
      if (!navigator) throw new Error('navigator not rendered')
      return { ...view, navigator }
    }

    it('writes React Router shaped history entries with an increasing index', async () => {
      window.history.replaceState({ navigationId: 1 }, '', appBase)
      const { navigator } = renderWithNavigator()

      act(() => navigator.push(`${appBase}/subpage/record-1`, { from: 'list' }))
      expect(window.history.state).toEqual({ usr: { from: 'list' }, key: expect.any(String), idx: 1 })
      act(() => navigator.replace({ pathname: `${appBase}/subpage/record-2`, search: '?a=1' }))
      expect(window.history.state).toEqual({ usr: null, key: expect.any(String), idx: 1 })

      expect(await screen.findByText('Subpage')).toBeTruthy()
      expect(screen.getByTestId('location').textContent).toBe(`${appBase}/subpage/record-2?a=1`)
    })

    it('creates and encodes hrefs like the browser router', () => {
      const { navigator } = renderWithNavigator()

      expect(navigator.createHref({ pathname: '/a b', search: '?q=1', hash: '#h' })).toBe('/a b?q=1#h')
      expect(navigator.encodeLocation?.('/a b?q=1#h')).toEqual({ pathname: '/a%20b', search: '?q=1', hash: '#h' })
      expect(navigator.encodeLocation?.('/trailing ')).toEqual({ pathname: '/trailing%20', search: '', hash: '' })
    })

    it('moves through the browser history with go', async () => {
      const { navigator } = renderWithNavigator()
      act(() => navigator.push(`${appBase}/subpage/record-1`))
      expect(await screen.findByText('Subpage')).toBeTruthy()

      act(() => navigator.go(-1))
      expect(await screen.findByText('Root page')).toBeTruthy()
    })

    it('rethrows a history state that cannot be cloned', () => {
      const { navigator } = renderWithNavigator()
      const pushStateSpy = jest.spyOn(window.history, 'pushState').mockImplementation(() => {
        throw new DOMException('cannot clone', 'DataCloneError')
      })
      try {
        expect(() => navigator.push(`${appBase}/subpage/record-1`, { fn: () => undefined })).toThrow('cannot clone')
      } finally {
        pushStateSpy.mockRestore()
      }
    })

    it.each(['pushState', 'replaceState'] as const)(
      'falls back to a document navigation when the browser rejects %s',
      (method) => {
        const { navigator } = renderWithNavigator()
        const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined)
        const historySpy = jest.spyOn(window.history, method).mockImplementation(() => {
          throw new DOMException('too many calls', 'SecurityError')
        })
        try {
          const target = `${appBase}/subpage/record-1`
          expect(() =>
            act(() => (method === 'pushState' ? navigator.push(target) : navigator.replace(target)))
          ).not.toThrow()
          expect(screen.getByTestId('location').textContent).toBe(appBase)
          expect(mockPublishedLocations).toEqual([])
        } finally {
          historySpy.mockRestore()
          consoleError.mockRestore()
        }
      }
    )

    it('starts from a history entry without state', async () => {
      window.history.replaceState(null, '', appBase)
      const { navigator } = renderWithNavigator()

      act(() => navigator.push(`${appBase}/subpage/record-1`))
      expect(window.history.state).toEqual({ usr: null, key: expect.any(String), idx: 1 })
      expect(await screen.findByText('Subpage')).toBeTruthy()
    })
  })
})
