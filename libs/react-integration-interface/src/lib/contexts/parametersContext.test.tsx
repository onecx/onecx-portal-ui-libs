/**
 * @vitest-environment jsdom
 */

import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { FakeTopic } from '@onecx/accelerator'
import {
  ParametersTopic,
  ShellCapability,
  type MfeInfo,
  type Parameters,
  type ParametersTopicPayload,
} from '@onecx/integration-interface'
import { ParametersProvider, useParameters } from './parametersContext'
import { AppStateContext, AppStateProvider, useAppState } from './appStateContext'
import { setCapabilities } from './shellCapability'

const mfe = (productName: string, appId: string): MfeInfo => ({
  productName,
  appId,
  mountPath: '/',
  remoteBaseUrl: '/',
  baseHref: '/',
  shellName: 'portal',
})

const entry = (productName: string, appId: string, parameters: Parameters) => ({ productName, appId, parameters })

const published: ParametersTopicPayload = {
  parameters: [entry('product', 'app', { k: 'own' }), entry('other', 'other-app', { k: 'foreign' })],
}

function renderParameters(payload: ParametersTopicPayload = published) {
  const parameters$: ParametersTopic = FakeTopic.create(payload)
  const currentMfe$ = FakeTopic.create(mfe('product', 'app'))
  const wrapper = ({ children }: { children: ReactNode }) => (
    <AppStateProvider value={{ currentMfe$ }}>
      <ParametersProvider value={{ parameters$ }}>{children}</ParametersProvider>
    </AppStateProvider>
  )
  return renderHook(() => useParameters(), { wrapper })
}

beforeEach(() => {
  setCapabilities([ShellCapability.PARAMETERS_TOPIC])
})

afterEach(() => {
  delete window['onecx-shell-capabilities']
})

describe('ParametersProvider topic', () => {
  it('given no supplied topic, when rendered, then a parameters topic is provided', () => {
    const { result } = renderHook(() => useParameters(), {
      wrapper: ({ children }) => (
        <AppStateProvider>
          <ParametersProvider>{children}</ParametersProvider>
        </AppStateProvider>
      ),
    })

    expect(result.current.parameters$).toBeInstanceOf(ParametersTopic)
  })

  it('given a supplied topic, when rendered, then it is provided', () => {
    const parameters$: ParametersTopic = FakeTopic.create<ParametersTopicPayload>()

    const { result } = renderHook(() => useParameters(), {
      wrapper: ({ children }) => (
        <AppStateProvider>
          <ParametersProvider value={{ parameters$ }}>{children}</ParametersProvider>
        </AppStateProvider>
      ),
    })

    expect(result.current.parameters$).toBe(parameters$)
  })
})

describe('ParametersProvider lookup', () => {
  it('given no parameters capability, when a published key is read, then the default is returned', async () => {
    setCapabilities([])
    const { result } = renderParameters()

    await expect(result.current.get('k', 'def')).resolves.toBe('def')
  })

  it('given a parameter of the current app, when read, then the published value is returned', async () => {
    const { result } = renderParameters()

    await expect(result.current.get('k', 'def')).resolves.toBe('own')
  })

  it('given no value for the key, when read, then the default is returned', async () => {
    const { result } = renderParameters()

    await expect(result.current.get('missing', 'def')).resolves.toBe('def')
  })
})

describe('ParametersProvider defaults and apps', () => {
  it('given a promise as default and no value, when read, then the promise result is returned', async () => {
    const { result } = renderParameters()

    await expect(result.current.get('missing', Promise.resolve('later'))).resolves.toBe('later')
  })

  it('given product and app id, when read, then the value of that app is returned', async () => {
    const { result } = renderParameters()

    await expect(result.current.get('k', 'def', 'other', 'other-app')).resolves.toBe('foreign')
  })
})

describe('ParametersProvider changes', () => {
  it('given another current app topic is supplied later, when read, then the value of its app is returned', async () => {
    const parameters$: ParametersTopic = FakeTopic.create(published)
    const supplied = { currentMfe$: FakeTopic.create(mfe('product', 'app')) }
    const SuppliedMfe = ({ children }: { children: ReactNode }) => (
      <AppStateContext.Provider value={{ ...useAppState(), currentMfe$: supplied.currentMfe$ }}>
        {children}
      </AppStateContext.Provider>
    )
    const { result, rerender } = renderHook(() => useParameters(), {
      wrapper: ({ children }) => (
        <AppStateProvider>
          <SuppliedMfe>
            <ParametersProvider value={{ parameters$ }}>{children}</ParametersProvider>
          </SuppliedMfe>
        </AppStateProvider>
      ),
    })

    supplied.currentMfe$ = FakeTopic.create(mfe('other', 'other-app'))
    rerender()

    await expect(result.current.get('k', 'def')).resolves.toBe('foreign')
  })
})

describe('useParameters', () => {
  it('given no provider, when the hook is used, then it throws', () => {
    expect(() => renderHook(() => useParameters())).toThrow('useParameters must be used within a ParametersProvider')
  })
})
