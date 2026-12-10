import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createContext, type ReactNode } from 'react'
import { ReplaySubject } from 'rxjs'
import type { CurrentLocationTopicPayload, MfeInfo } from '@onecx/integration-interface'

// End-to-end check of the contract between the real SyncedRouterProvider (@onecx/react-webcomponents) and the
// real GuardsConnector: only the transports (topics and the accelerator Gatherer) are mocked.

jest.mock('react-router', () => {
  // React Router needs TextEncoder, which jsdom does not provide.
  const { TextDecoder, TextEncoder } = jest.requireActual<typeof import('node:util')>('node:util')
  Object.assign(globalThis, { TextDecoder, TextEncoder })
  return jest.requireActual('react-router')
})

const mockLocationListeners: ((location: CurrentLocationTopicPayload) => void)[] = []
const mockEventsPublished: unknown[] = []
jest.mock('@onecx/integration-interface', () => ({
  CurrentLocationTopic: class {
    subscribe(listener: (location: CurrentLocationTopicPayload) => void) {
      mockLocationListeners.push(listener)
      return {
        unsubscribe: () => mockLocationListeners.splice(mockLocationListeners.indexOf(listener), 1),
      }
    }
    publish() {
      return Promise.resolve()
    }
    destroy() {
      return undefined
    }
  },
  EventsTopic: class {
    publish(event: unknown) {
      mockEventsPublished.push(event)
      return Promise.resolve()
    }
    destroy() {
      return undefined
    }
  },
}))

jest.mock('@onecx/react-integration-interface', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  return {
    AppStateContext: React.createContext({}),
    useTopic: (_value: unknown, TopicClass: new () => unknown) => React.useState(() => new TopicClass())[0],
    useAppState: () => ({}),
    useConfiguration: () => ({ config: undefined }),
  }
})

let mockGatherAnswers: boolean[] = []
let mockAnswerGuardCheck: ((request: { url: string }) => Promise<boolean>) | undefined
jest.mock('@onecx/accelerator', () => ({
  ...jest.requireActual('@onecx/accelerator'),
  Gatherer: class {
    constructor(_name: string, _version: number, callback: (request: { url: string }) => Promise<boolean>) {
      mockAnswerGuardCheck = callback
    }
    gather() {
      return Promise.resolve(mockGatherAnswers)
    }
    destroy() {
      mockAnswerGuardCheck = undefined
    }
  },
}))

/* eslint-disable @typescript-eslint/no-require-imports */
const { useLocation, useNavigate } = require('react-router') as typeof import('react-router')
const { AppStateContext } = require('@onecx/react-integration-interface') as {
  AppStateContext: ReturnType<typeof createContext>
}
const { SyncedRouterProvider } = require('@onecx/react-webcomponents') as typeof import('@onecx/react-webcomponents')
const { GuardsConnector } = require('./guards-connector') as typeof import('./guards-connector')
const { useCanActivate, useCanDeactivate } = require('./use-synced-guards') as typeof import('./use-synced-guards')
/* eslint-enable @typescript-eslint/no-require-imports */

const appBase = '/app/sample-app'
let allowLeave = true
let allowActivate = true
const leaveModes: string[] = []

const Page = () => {
  const location = useLocation()
  const navigate = useNavigate()
  useCanDeactivate(({ mode }) => {
    leaveModes.push(mode)
    return allowLeave
  })
  useCanActivate(`${appBase}/*`, () => allowActivate)
  return (
    <>
      <output data-testid="location">{location.pathname}</output>
      <button onClick={() => navigate(`${appBase}/details`)}>Open details</button>
    </>
  )
}

const renderApp = (children: ReactNode = <Page />) => {
  const currentMfe$ = new ReplaySubject<MfeInfo>(1)
  currentMfe$.next({
    appId: 'sample-app',
    productName: 'sample',
    baseHref: '/sample-app/',
    mountPath: '',
    remoteBaseUrl: '',
    shellName: 'portal',
  })
  return render(
    <AppStateContext.Provider value={{ currentMfe$ }}>
      <SyncedRouterProvider entrypoint="app">
        <GuardsConnector>{children}</GuardsConnector>
      </SyncedRouterProvider>
    </AppStateContext.Provider>
  )
}

describe('GuardsConnector with SyncedRouterProvider', () => {
  beforeEach(() => {
    mockLocationListeners.length = 0
    mockEventsPublished.length = 0
    mockGatherAnswers = []
    allowLeave = true
    allowActivate = true
    leaveModes.length = 0
    document.querySelector('base')?.remove()
    const base = document.createElement('base')
    base.setAttribute('href', '/app/')
    document.head.append(base)
    window.history.replaceState({}, '', appBase)
  })

  it('cancels an own navigation when a local canDeactivate guard refuses, and allows it later', async () => {
    renderApp()
    await screen.findByText('Open details')
    const pushStateSpy = jest.spyOn(window.history, 'pushState')
    allowLeave = false

    fireEvent.click(screen.getByText('Open details'))
    await waitFor(() => expect(leaveModes).toEqual(['navigationRequested']))
    expect(pushStateSpy).not.toHaveBeenCalled()
    expect(screen.getByTestId('location').textContent).toBe(appBase)

    allowLeave = true
    fireEvent.click(screen.getByText('Open details'))
    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe(`${appBase}/details`))
    expect(window.location.pathname).toBe(`${appBase}/details`)
    pushStateSpy.mockRestore()
  })

  it('cancels an own navigation when another app refuses it', async () => {
    renderApp()
    await screen.findByText('Open details')
    mockGatherAnswers = [true, false]
    const pushStateSpy = jest.spyOn(window.history, 'pushState')

    fireEvent.click(screen.getByText('Open details'))
    await act(() => new Promise((resolve) => setTimeout(resolve, 10)))

    expect(pushStateSpy).not.toHaveBeenCalled()
    expect(leaveModes).toEqual([])
    expect(screen.getByTestId('location').textContent).toBe(appBase)
    pushStateSpy.mockRestore()
  })

  it("answers another app's guard check from the local guards without navigating", async () => {
    renderApp()
    await screen.findByText('Open details')
    const pushStateSpy = jest.spyOn(window.history, 'pushState')
    const replaceStateSpy = jest.spyOn(window.history, 'replaceState')

    allowLeave = false
    await expect(mockAnswerGuardCheck?.({ url: '/other-app/page' })).resolves.toBe(false)
    allowLeave = true
    await expect(mockAnswerGuardCheck?.({ url: '/other-app/page' })).resolves.toBe(true)

    expect(leaveModes).toEqual(['guardCheck', 'guardCheck'])
    expect(pushStateSpy).not.toHaveBeenCalled()
    expect(replaceStateSpy).not.toHaveBeenCalled()
    expect(screen.getByTestId('location').textContent).toBe(appBase)
    pushStateSpy.mockRestore()
    replaceStateSpy.mockRestore()
  })

  it('runs the guards of a shell sync without letting them veto it', async () => {
    renderApp()
    await screen.findByText('Open details')
    await waitFor(() => expect(mockLocationListeners).toHaveLength(1))
    allowLeave = false

    act(() => {
      window.history.pushState({ navigationId: 2 }, '', `${appBase}/details`)
      mockLocationListeners[0]({ url: 'sample-app/details', isFirst: false })
    })

    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe(`${appBase}/details`))
    expect(leaveModes).toEqual(['routerSync'])
  })

  it('asks the shell to revert the initial navigation when a canActivate guard refuses it', async () => {
    allowActivate = false
    renderApp()

    await waitFor(() => expect(mockEventsPublished).toEqual([{ type: 'revertNavigation' }]))
  })

  it('does not revert an initial navigation the guards allow', async () => {
    renderApp()
    await screen.findByText('Open details')
    await act(() => new Promise((resolve) => setTimeout(resolve, 10)))

    expect(mockEventsPublished).toEqual([])
  })
})
