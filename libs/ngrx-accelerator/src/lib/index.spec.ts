import {
  createChildSelectors,
  createFragmentParamsEffect,
  createNestedKeyConfiguration,
  createQueryParamsEffect,
  filterForNavigatedTo,
  filterOutFragmentParamsHaveNotChanged,
  filterOutOnlyFragmentParamsChanged,
  filterOutOnlyQueryParamsChanged,
  filterOutQueryParamsHaveNotChanged,
  getFragmentPrefix,
  lazyLoadingMergeReducer,
  parseFragmentParams,
} from '../index'

describe('ngrx-accelerator public exports', () => {
  it.each([
    ['createFragmentParamsEffect', createFragmentParamsEffect],
    ['createQueryParamsEffect', createQueryParamsEffect],
    ['filterForNavigatedTo', filterForNavigatedTo],
    ['filterOutFragmentParamsHaveNotChanged', filterOutFragmentParamsHaveNotChanged],
    ['filterOutOnlyFragmentParamsChanged', filterOutOnlyFragmentParamsChanged],
    ['filterOutOnlyQueryParamsChanged', filterOutOnlyQueryParamsChanged],
    ['filterOutQueryParamsHaveNotChanged', filterOutQueryParamsHaveNotChanged],
    ['createChildSelectors', createChildSelectors],
    ['lazyLoadingMergeReducer', lazyLoadingMergeReducer],
    ['createNestedKeyConfiguration', createNestedKeyConfiguration],
    ['getFragmentPrefix', getFragmentPrefix],
    ['parseFragmentParams', parseFragmentParams],
  ])('given the package entry point, when it is imported, then %s is a function', (_name, exported) => {
    expect(exported).toBeInstanceOf(Function)
  })
})
