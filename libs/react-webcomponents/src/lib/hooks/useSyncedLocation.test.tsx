import type { PropsWithChildren } from 'react'
import { renderHook } from '@testing-library/react'
import { SyncedLocationContext } from '../contexts/syncedLocationContext'
import { useSyncedLocation } from './useSyncedLocation'

describe('useSyncedLocation', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('given no provider, when the hook renders, then it throws an error naming the provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)

    expect(() => renderHook(() => useSyncedLocation())).toThrow('SyncedRouterProvider')
  })

  it('given a provider with a payload, when the hook renders, then it returns that payload', () => {
    const payload = { url: '/x', isFirst: true }
    const wrapper = ({ children }: PropsWithChildren) => (
      <SyncedLocationContext.Provider value={payload}>{children}</SyncedLocationContext.Provider>
    )

    const { result } = renderHook(() => useSyncedLocation(), { wrapper })

    expect(result.current).toBe(payload)
  })
})
