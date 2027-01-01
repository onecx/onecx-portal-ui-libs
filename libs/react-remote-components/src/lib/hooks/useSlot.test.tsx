import { renderHook } from '@testing-library/react'
import { type PropsWithChildren } from 'react'
import { of } from 'rxjs'
import { RemoteComponentsTopic } from '@onecx/integration-interface'
import { SlotContext } from '../contexts/slotContext'
import type { SlotServiceInterface } from '../models'
import { useSlot } from './useSlot'

const topics: RemoteComponentsTopic[] = []

function createSlotService(): SlotServiceInterface {
  const remoteComponents$ = new RemoteComponentsTopic()
  topics.push(remoteComponents$)
  return {
    remoteComponents$,
    getComponentsForSlot: () => of([]),
    isSomeComponentDefinedForSlot: () => of(false),
    loadComponent: () => undefined,
  }
}

describe('useSlot', () => {
  afterEach(() => {
    topics.splice(0).forEach((topic) => topic.destroy())
  })

  it('given no provider, when useSlot is rendered, then it throws a descriptive error', () => {
    expect(() => renderHook(() => useSlot())).toThrow('useSlot must be used within a SlotProvider')
  })

  it('given a provider, when useSlot is rendered, then it returns the slot service of the provider', () => {
    const slotService = createSlotService()
    const wrapper = ({ children }: PropsWithChildren) => (
      <SlotContext.Provider value={slotService}>{children}</SlotContext.Provider>
    )

    const { result } = renderHook(() => useSlot(), { wrapper })

    expect(result.current).toBe(slotService)
  })
})
