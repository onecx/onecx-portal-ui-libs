import { lazyLoadingMergeReducer } from './lazy-loading-merge-reducer'

const REHYDRATE = { type: 'REHYDRATE' }

describe('lazyLoadingMergeReducer', () => {
  it('given a loaded slice, when rehydrated, then it is deep merged and unloaded slices are not added', () => {
    const state = { list: { page: 1, view: { sort: 'asc', size: 10 } } }

    const result = lazyLoadingMergeReducer(state, { list: { view: { size: 50 } }, detail: { id: 'x' } }, REHYDRATE)

    expect(result).toEqual({ list: { page: 1, view: { sort: 'asc', size: 50 } } })
  })

  it('given a stored array, when rehydrated, then it replaces the array of the state', () => {
    const state = { list: { ids: [1, 2, 3] } }

    const result = lazyLoadingMergeReducer(state, { list: { ids: [9] } }, REHYDRATE)

    expect(result).toEqual({ list: { ids: [9] } })
  })

  it.each([
    ['for an unloaded slice only', { detail: { id: 'x' } }],
    ['with nothing in it', {}],
  ])('given a stored state %s, when rehydrated, then the same state is returned', (_given, stored) => {
    const state = { list: { page: 1 } }

    const result = lazyLoadingMergeReducer(state, stored, REHYDRATE)

    expect(result).toBe(state)
  })

  it.each([null, false, 0, ''])('given a slice that is %j, when rehydrated, then it keeps its value', (value) => {
    const result = lazyLoadingMergeReducer({ draft: value }, { draft: 'stored' }, REHYDRATE)

    expect(result).toEqual({ draft: value })
  })

  it('given rehydrated slices, when the reducer ran, then only they are removed from the stored copy', () => {
    const stored = { list: { page: 5 }, detail: { id: 'x' } }

    lazyLoadingMergeReducer({ list: { page: 1 } }, stored, REHYDRATE)

    expect(stored).toEqual({ detail: { id: 'x' } })
  })
})
