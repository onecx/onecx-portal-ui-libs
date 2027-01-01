import { createFeatureSelector } from '@ngrx/store'
import { createChildSelectors } from './create-child-selectors'

interface SearchState {
  name: string
  items: string[]
  pageSize: number
}

const initialState: SearchState = { name: '', items: [], pageSize: 10 }
const items = ['a', 'b']
const store = { search: { name: 'OneCX', items, pageSize: 50 } }
const selectSearch = createFeatureSelector<SearchState>('search')

describe('createChildSelectors', () => {
  it('given an initial child state, when called, then there is one selector per key', () => {
    const selectors = createChildSelectors(selectSearch, initialState)

    expect(Object.keys(selectors)).toEqual(['selectName', 'selectItems', 'selectPageSize'])
  })

  it('given a state with the feature, when a child selector is applied, then it returns the value of its key', () => {
    const { selectName } = createChildSelectors(selectSearch, initialState)

    expect(selectName(store)).toBe('OneCX')
  })

  it('given a key in camel case, when its selector is applied, then it returns the value itself', () => {
    const { selectPageSize } = createChildSelectors(selectSearch, initialState)

    expect(selectPageSize(store)).toBe(50)
  })

  it('given an object value, when its selector is applied, then it returns the same object', () => {
    const { selectItems } = createChildSelectors(selectSearch, initialState)

    expect(selectItems(store)).toBe(items)
  })

  it('given a feature that is not registered yet, when a child selector is applied, then it returns undefined', () => {
    const { selectName } = createChildSelectors(selectSearch, initialState)

    const name = selectName({})

    expect(name).toBeUndefined()
  })

  it('given an empty initial state, when called, then no selectors are returned', () => {
    const selectors = createChildSelectors(createFeatureSelector<Record<string, never>>('empty'), {})

    expect(selectors).toStrictEqual({})
  })
})
