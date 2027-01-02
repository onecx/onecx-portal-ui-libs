import { constructEndpointUrl } from './workspace.utils'

const buildUrl = (path: string, parameters: Record<string, unknown>, warn = vi.fn()) =>
  constructEndpointUrl({ endpoints: [{ name: 'a', path }] }, 'a', parameters, warn)

const missingParam = (name: string) => `Searched param "${name}" was not found in given param list `

describe('constructEndpointUrl with path parameters', () => {
  it('given a value with two dollar signs, when the url is built, then the value is unchanged', () => {
    expect(buildUrl('/x/{id}', { id: 'a$$b' })).toBe('/x/a$$b')
  })

  it('given a value with a dollar ampersand, when the url is built, then the value is unchanged', () => {
    expect(buildUrl('/x/{id}', { id: 'a$&b' })).toBe('/x/a$&b')
  })

  it('given a value looking like another placeholder, when the url is built, then it stays literal', () => {
    expect(buildUrl('/x/{id}/{o}', { id: '{o}', o: 'Q' })).toBe('/x/{o}/Q')
  })

  it('given a value equal to its own placeholder, when the url is built, then it stays literal', () => {
    expect(buildUrl('/x/{id}', { id: '{id}' })).toBe('/x/{id}')
  })

  it('given a parameter used twice, when the url is built, then both are replaced', () => {
    expect(buildUrl('/x/{id}/{id}', { id: '7' })).toBe('/x/7/7')
  })

  it('given two missing parameters, when the url is built, then it is empty with one warning for the first', () => {
    const warn = vi.fn()

    const url = buildUrl('/x/{id}/{o}', {}, warn)

    expect(url).toBe('')
    expect(warn.mock.calls).toEqual([[missingParam('id')]])
  })

  it('given an empty placeholder, when the url is built, then it is empty with a warning', () => {
    const warn = vi.fn()

    const url = buildUrl('/x/{}', {}, warn)

    expect(url).toBe('')
    expect(warn.mock.calls).toEqual([[missingParam('')]])
  })

  it('given an unclosed placeholder, when the url is built, then it is empty', () => {
    expect(buildUrl('/x/{id', { id: '7' })).toBe('')
  })
})
