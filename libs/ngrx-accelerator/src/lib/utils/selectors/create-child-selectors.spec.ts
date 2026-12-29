import { createSelector } from '@ngrx/store'
import { createChildSelectors } from './create-child-selectors'

interface FeatureState {
  filter: Record<string, any>
}

interface ChildState {
  page: number
  sort: string
}

const FEATURE_STATE = { filter: { page: 1, sort: 'asc' } } as FeatureState

function featureSelector() {
  return createSelector(
    (state: FeatureState) => state.filter,
    (filter) => filter as ChildState
  )
}

describe('createChildSelectors', () => {
  it('given an initial child state, when the selectors are created, then one selector per key is provided', () => {
    const childSelectors = createChildSelectors(featureSelector() as any, { page: 1, sort: 'asc' } as ChildState)

    expect(Object.keys(childSelectors)).toEqual(['selectPage', 'selectSort'])
  })

  it('given a feature state, when a child selector is called, then it returns the matching child property', () => {
    const childSelectors = createChildSelectors(featureSelector() as any, { page: 1, sort: 'asc' } as ChildState)
    const state = createSelector(
      () => FEATURE_STATE,
      (feature) => feature
    )

    const page = childSelectors.selectPage(state(state as any))
    const sort = childSelectors.selectSort(state(state as any))

    expect(page).toBe(1)
    expect(sort).toBe('asc')
  })

  it('given an empty initial child state, when the selectors are created, then no selector is provided', () => {
    const childSelectors = createChildSelectors(featureSelector() as any, {})

    expect(Object.keys(childSelectors)).toHaveLength(0)
  })

  it('given a feature state without the child section, when a child selector is called, then it returns undefined', () => {
    const childSelectors = createChildSelectors(featureSelector() as any, { page: 1, sort: 'asc' } as ChildState)
    const state = createSelector(
      () => ({ filter: undefined }) as unknown as FeatureState,
      (feature) => feature
    )

    const page = childSelectors.selectPage(state(state as any))

    expect(page).toBeUndefined()
  })
})
