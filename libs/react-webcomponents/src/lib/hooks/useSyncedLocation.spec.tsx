import { renderHook } from '@testing-library/react'
import { createElement, type ReactNode } from 'react'
import '../../../test-support/synced-location-scoping.fixture'
import { SyncedLocationContext } from '../contexts/syncedLocationContext'
import { useSyncedLocation } from './useSyncedLocation'

describe('useSyncedLocation', () => {
  it('returns the synced location payload of the enclosing provider', () => {
    const payload = { url: 'sample-app/list', isFirst: false }
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(SyncedLocationContext.Provider, { value: payload }, children)

    const { result } = renderHook(() => useSyncedLocation(), { wrapper })

    expect(result.current).toBe(payload)
  })

  it('throws outside a SyncedRouterProvider', () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined)
    try {
      expect(() => renderHook(() => useSyncedLocation())).toThrow('must be used within a SyncedRouterProvider')
    } finally {
      jest.mocked(console.error).mockRestore()
    }
  })
})
