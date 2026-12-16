import { act, render } from '@testing-library/react'
import { useInsertionEffect, useState, type Context } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { ReplaySubject } from 'rxjs'
import type { CurrentLocationTopicPayload, MfeInfo } from '@onecx/integration-interface'
import { AppStateContext } from '@onecx/react-integration-interface'
import { SyncedRouterProvider } from '../src/lib/contexts/syncedLocationContext'
import {
  useSyncedNavigation,
  type SyncedNavigationGuard,
  type SyncedShellGuard,
} from '../src/lib/contexts/syncedNavigation'

jest.mock('react-router', () => {
  const { TextDecoder, TextEncoder } = jest.requireActual<typeof import('node:util')>('node:util')
  Object.assign(globalThis, { TextDecoder, TextEncoder })
  return jest.requireActual('react-router')
})

const mockListeners: ((location: CurrentLocationTopicPayload) => void)[] = []
jest.mock('@onecx/integration-interface', () => ({
  CurrentLocationTopic: class {
    subscribe(listener: (location: CurrentLocationTopicPayload) => void) {
      mockListeners.push(listener)
      return { unsubscribe: () => mockListeners.splice(mockListeners.indexOf(listener), 1) }
    }
    publish() {
      return Promise.resolve()
    }
    destroy() {
      return undefined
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

export const home = '/app/home'
export const privateUrl = '/app/private'
export const login = '/app/login'
export const other = '/app/other'
const MockAppStateContext = AppStateContext as unknown as Context<{ currentMfe$: ReplaySubject<MfeInfo> }>

export function notifyShellCoordination() {
  mockListeners.forEach((listener) => listener({ url: 'changed', isFirst: false }))
}

export function followShellCoordination(url: string) {
  act(() => {
    window.history.pushState({}, '', url)
    notifyShellCoordination()
  })
}

export function setupShellRequestCoordination() {
  beforeEach(() => {
    mockListeners.length = 0
    document.querySelector('base')?.remove()
    const element = document.createElement('base')
    element.setAttribute('href', '/app/')
    document.head.append(element)
    window.history.replaceState({}, '', home)
  })
}

interface PageProps {
  id: string
  shell: SyncedShellGuard
  own?: SyncedNavigationGuard
}

interface PageViewProps {
  id: string
  pathname: string
  outcome: string
  onNavigate: () => void
  onReplace: () => void
}

function PageView({ id, pathname, outcome, onNavigate, onReplace }: PageViewProps) {
  return (
    <>
      <output data-testid={id}>{pathname}</output>
      <button onClick={onNavigate}>Other {id}</button>
      <button onClick={onReplace}>Replace {id}</button>
      <output data-testid={`outcome-${id}`}>{outcome}</output>
    </>
  )
}

function usePageGuards(
  navigation: ReturnType<typeof useSyncedNavigation>,
  shell: SyncedShellGuard,
  own?: SyncedNavigationGuard
) {
  useInsertionEffect(() => {
    const shellUnsubscribe = navigation.registerShellGuard?.(shell)
    const ownUnsubscribe = own ? navigation.registerNavigationGuard(own) : undefined
    return () => {
      shellUnsubscribe?.()
      ownUnsubscribe?.()
    }
  }, [navigation, shell, own])
}

function Page({ id, shell, own }: PageProps) {
  const navigation = useSyncedNavigation()
  const location = useLocation()
  const navigate = useNavigate()
  const [outcome, setOutcome] = useState('pending')
  usePageGuards(navigation, shell, own)
  const onReplace = () => {
    void navigation.replaceWithResult?.(login).then(setOutcome)
  }
  return (
    <PageView
      id={id}
      pathname={location.pathname}
      outcome={outcome}
      onNavigate={() => navigate(other)}
      onReplace={onReplace}
    />
  )
}

export function RouterPage(props: PageProps) {
  return (
    <SyncedRouterProvider entrypoint="remote">
      <Page {...props} />
    </SyncedRouterProvider>
  )
}

export function renderScopedApp(own: SyncedNavigationGuard) {
  const currentMfe$ = new ReplaySubject<MfeInfo>(1)
  currentMfe$.next({
    appId: 'home',
    productName: 'sample',
    baseHref: '/home/',
    mountPath: '',
    remoteBaseUrl: '',
    shellName: 'portal',
  })
  return render(
    <MockAppStateContext.Provider value={{ currentMfe$ }}>
      <SyncedRouterProvider entrypoint="app">
        <Page id="page" shell={async () => true} own={own} />
      </SyncedRouterProvider>
    </MockAppStateContext.Provider>
  )
}
