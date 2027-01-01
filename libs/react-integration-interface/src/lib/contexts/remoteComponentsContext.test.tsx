/**
 * @vitest-environment jsdom
 */

import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { RemoteComponentsTopic } from '@onecx/integration-interface'
import { RemoteComponentsProvider, useRemoteComponents } from './remoteComponentsContext'

describe('RemoteComponentsProvider', () => {
  const supplied: RemoteComponentsTopic[] = []

  afterEach(() => {
    supplied.splice(0).forEach((topic) => topic.destroy())
  })

  it('given no provider, when useRemoteComponents is rendered, then it throws', () => {
    expect(() => renderHook(() => useRemoteComponents())).toThrow(
      'useRemoteComponents must be used within a RemoteComponentsProvider'
    )
  })

  it('given no value, when the provider mounts, then a remote components topic is available', () => {
    const { result } = renderHook(() => useRemoteComponents(), { wrapper: RemoteComponentsProvider })

    expect(result.current.remoteComponents$).toBeInstanceOf(RemoteComponentsTopic)
  })

  it('given a supplied topic, when the provider mounts, then that topic is provided', () => {
    const remoteComponents$ = new RemoteComponentsTopic()
    supplied.push(remoteComponents$)
    const wrapper = ({ children }: { children: ReactNode }) => (
      <RemoteComponentsProvider value={{ remoteComponents$ }}>{children}</RemoteComponentsProvider>
    )

    const { result } = renderHook(() => useRemoteComponents(), { wrapper })

    expect(result.current.remoteComponents$).toBe(remoteComponents$)
  })
})
