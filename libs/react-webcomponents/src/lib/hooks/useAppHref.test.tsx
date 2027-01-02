import { renderHook, waitFor } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import {
  type Config,
  ConfigurationTopic,
  CurrentMfeTopic,
  CurrentWorkspaceTopic,
  type MfeInfo,
  type Workspace,
} from '@onecx/integration-interface'
import { AppStateProvider, ConfigurationContext } from '@onecx/react-integration-interface'
import { useAppHref } from './useAppHref'

const mfe: MfeInfo = {
  mountPath: '/mfe',
  remoteBaseUrl: 'https://h/mfe/',
  baseHref: '/mfe/',
  shellName: 'shell',
  appId: 'app',
  productName: 'product',
}
const workspace: Workspace = {
  workspaceName: 'w',
  portalName: 'w',
  microfrontendRegistrations: [],
  baseUrl: 'https://h',
}
const EMPTY_VALUES = { baseUrl: '', appBaseHref: '', href: '' }

const topics: Array<{ destroy: () => void }> = []

function createTopic<T extends { destroy: () => void }>(topic: T): T {
  topics.push(topic)
  return topic
}

function destroyTopics() {
  topics.splice(0).forEach((topic) => topic.destroy())
}

function configurationOf(config: Config, config$: ConfigurationTopic) {
  return {
    config,
    config$,
    isInitialized: Promise.resolve(),
    getConfig: vi.fn(),
    getProperty: vi.fn(),
    setProperty: vi.fn(),
    init: vi.fn(),
  }
}

function renderAppHref(initialConfig: Config = { APP_BASE_HREF: '/app/' }) {
  const currentMfe$ = createTopic(new CurrentMfeTopic())
  const currentWorkspace$ = createTopic(new CurrentWorkspaceTopic())
  const config$ = createTopic(new ConfigurationTopic())
  let config = initialConfig
  const wrapper = ({ children }: PropsWithChildren) => (
    <ConfigurationContext.Provider value={configurationOf(config, config$)}>
      <AppStateProvider value={{ currentMfe$, currentWorkspace$ }}>{children}</AppStateProvider>
    </ConfigurationContext.Provider>
  )
  const view = renderHook(() => useAppHref(), { wrapper })
  const changeConfig = (next: Config) => {
    config = next
    view.rerender()
  }
  const emit = async (mfeInfo: MfeInfo = mfe, currentWorkspace: Workspace = workspace) => {
    await currentMfe$.publish(mfeInfo)
    await currentWorkspace$.publish(currentWorkspace)
  }
  return { result: view.result, emit, changeConfig }
}

const expectValues = (result: { current: object }, values: object) =>
  waitFor(() => expect(result.current).toEqual(values))

describe('useAppHref with the app state and configuration', () => {
  afterEach(destroyTopics)

  it('given nothing emitted yet, when the hook renders, then every value is empty', () => {
    const { result } = renderAppHref()

    expect(result.current).toEqual(EMPTY_VALUES)
  })

  it('given an MFE, a workspace and an app base href, when they are emitted, then they make up the values', async () => {
    const { result, emit } = renderAppHref()

    await emit()

    await expectValues(result, { baseUrl: 'https://h', appBaseHref: '/app', href: '/app/mfe' })
  })

  it('given an MFE without base href, when emitted, then the href is the app base href', async () => {
    const { result, emit } = renderAppHref()

    await emit({ ...mfe, baseHref: '' })

    await expectValues(result, { baseUrl: 'https://h', appBaseHref: '/app', href: '/app' })
  })
})

describe('useAppHref with incomplete values and changes', () => {
  afterEach(destroyTopics)

  it('given a workspace with an empty base URL, when emitted, then the base URL is empty', async () => {
    const { result, emit } = renderAppHref()

    await emit(mfe, { ...workspace, baseUrl: '' })

    await expectValues(result, { baseUrl: '', appBaseHref: '/app', href: '/app/mfe' })
  })

  it('given a configuration without app base href, when emitted, then the app base href is empty', async () => {
    const { result, emit } = renderAppHref({})

    await emit()

    await expectValues(result, { baseUrl: 'https://h', appBaseHref: '', href: '/mfe' })
  })

  it('given provided values, when the configuration changes, then the values follow it', async () => {
    const { result, emit, changeConfig } = renderAppHref()
    await emit()
    await expectValues(result, { baseUrl: 'https://h', appBaseHref: '/app', href: '/app/mfe' })

    changeConfig({ APP_BASE_HREF: '/next/' })

    await expectValues(result, { baseUrl: 'https://h', appBaseHref: '/next', href: '/next/mfe' })
  })
})
