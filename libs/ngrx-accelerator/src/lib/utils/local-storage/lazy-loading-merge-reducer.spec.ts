import { lazyLoadingMergeReducer } from './lazy-loading-merge-reducer'

describe('lazyLoadingMergeReducer', () => {
  it('given a stored key the state owns, when rehydrated, then the stored value overwrites the state value', () => {
    const state = { page: 1, sort: 'asc' }

    const result = lazyLoadingMergeReducer(state, { page: 5 }, { type: 'REHYDRATE' })

    expect(result).toEqual({ page: 5, sort: 'asc' })
  })

  it('given a stored key the state does not own, when rehydrated, then the state is unchanged', () => {
    const state = { page: 1 }

    const result = lazyLoadingMergeReducer(state, { other: 'value' }, { type: 'REHYDRATE' })

    expect(result).toEqual({ page: 1 })
  })

  it('given a stored array, when rehydrated, then the stored array replaces the state array', () => {
    const state = { ids: [1, 2, 3] }

    const result = lazyLoadingMergeReducer(state, { ids: [9] }, { type: 'REHYDRATE' })

    expect(result).toEqual({ ids: [9] })
  })

  it('given rehydrated keys, when merged, then the merged keys are removed from the rehydrated state', () => {
    const rehydratedState: Record<string, unknown> = { page: 5, untouched: 'value' }

    lazyLoadingMergeReducer({ page: 1 }, rehydratedState, { type: 'REHYDRATE' })

    expect(rehydratedState).toEqual({ untouched: 'value' })
  })

  it('given no rehydrated key the state owns, when rehydrated, then the state is returned unchanged', () => {
    const state = { page: 1 }

    const result = lazyLoadingMergeReducer(state, {}, { type: 'REHYDRATE' })

    expect(result).toBe(state)
  })
})
