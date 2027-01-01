import { getFragmentPrefix, parseFragmentParams } from '../index'

describe('ngrx-accelerator fragment parameter exports', () => {
  it.each([
    ['getFragmentPrefix', getFragmentPrefix],
    ['parseFragmentParams', parseFragmentParams],
  ])('given the package entry point, when it is imported, then %s is a function', (_name, exported) => {
    expect(exported).toBeInstanceOf(Function)
  })
})
