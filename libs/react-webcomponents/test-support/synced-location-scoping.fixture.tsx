import { act, render } from '@testing-library/react'
import { TextDecoder, TextEncoder } from 'node:util'
import { createElement, Fragment, type ReactNode } from 'react'
import { ReplaySubject } from 'rxjs'
import type { MfeInfo } from '@onecx/integration-interface'

Object.assign(globalThis, { TextDecoder, TextEncoder })

export const mockListeners: ((value: { url: string; isFirst: boolean }) => void)[] = []
export const mockPublished: { url: string; isFirst: boolean }[] = []
export const mockPublication: { mode: 'success' | 'throw' | 'throw-after-send' | 'reject'; attempts: number } = {
  mode: 'success',
  attempts: 0,
}
jest.mock('@onecx/integration-interface', () => ({
  CurrentLocationTopic: class {
    subscribe(listener: (value: { url: string; isFirst: boolean }) => void) {
      mockListeners.push(listener)
      return { unsubscribe: () => mockListeners.splice(mockListeners.indexOf(listener), 1) }
    }
    publish(location: { url: string; isFirst: boolean }) {
      mockPublication.attempts += 1
      if (mockPublication.mode === 'throw') throw new Error('transport failed')
      mockPublished.push(location)
      if (mockPublication.mode === 'throw-after-send') throw new Error('transport failed after send')
      if (mockPublication.mode === 'reject') return Promise.reject(new Error('delivery uncertain'))
      return Promise.resolve()
    }
  },
}))
jest.mock('@onecx/react-integration-interface', () =>
  jest.requireActual<typeof import('./router-module-mocks')>('./router-module-mocks').createReactIntegrationMock()
)
jest.mock('@onecx/accelerator', () =>
  jest.requireActual<typeof import('./router-module-mocks')>('./router-module-mocks').createAcceleratorMock()
)
jest.mock('../src/lib/utils/logger.utils', () =>
  jest.requireActual<typeof import('./router-module-mocks')>('./router-module-mocks').createLoggerMock()
)

const { useLocation } = jest.requireActual<typeof import('react-router')>('react-router')
const { AppStateContext } = jest.requireMock<{ AppStateContext: React.Context<object> }>(
  '@onecx/react-integration-interface'
)
const { SyncedRouterProvider, useBrowserTraversalPublicationFailure } = jest.requireActual<
  typeof import('../src/lib/contexts/syncedLocationContext')
>('../src/lib/contexts/syncedLocationContext')

export const base = '/app/sample-app'
export const mfe: MfeInfo = {
  baseHref: '/sample-app/',
  mountPath: '',
  remoteBaseUrl: '',
  shellName: 'portal',
  appId: 'sample-app',
  productName: 'sample',
}
const Location = () => {
  const { pathname, search, hash } = useLocation()
  const failure = useBrowserTraversalPublicationFailure()
  return createElement(
    Fragment,
    null,
    createElement('output', null, `${pathname}${search}${hash}`),
    failure &&
      createElement(
        'output',
        {
          'data-testid': 'publication-failure',
          'data-phase': failure.phase,
          'data-delivery': failure.delivery,
        },
        String(failure.error)
      )
  )
}
export const mountWithControls = (entrypoint: 'app' | 'remote', children?: ReactNode) => {
  const currentMfe$ = new ReplaySubject<MfeInfo>(1)
  const { unmount } = render(
    createElement(
      AppStateContext.Provider,
      { value: { currentMfe$ } },
      createElement(SyncedRouterProvider, { entrypoint, children: children ?? createElement(Location) })
    )
  )
  return { currentMfe$, unmount }
}
export const mount = (entrypoint: 'app' | 'remote', children?: ReactNode) =>
  mountWithControls(entrypoint, children).currentMfe$
export const follow = (url: string) => {
  act(() => {
    window.history.pushState({}, '', url)
    mockListeners.forEach((listener) => listener({ url: url.slice(5), isFirst: false }))
    jest.advanceTimersByTime(0)
  })
}
export const resetScopingFixture = () => {
  jest.useFakeTimers()
  mockPublished.length = 0
  mockPublication.mode = 'success'
  mockPublication.attempts = 0
  window.history.replaceState({}, '', base)
}
