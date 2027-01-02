import type { Endpoint } from '../topics/current-workspace/v1/endpoint.model'
import { constructEndpointUrl } from './workspace.utils'

const resolveA = (endpoints: Endpoint[], warn = vi.fn()) => constructEndpointUrl({ endpoints }, 'a', {}, warn)

const missingEndpoint = 'No endpoint or endpoint.path could be found'

describe('constructEndpointUrl with endpoint aliases', () => {
  it('given an endpoint aliasing itself, when the url is built, then it is empty and a warning is given', () => {
    const warn = vi.fn()

    const url = resolveA([{ name: 'a', path: '[[a]]' }], warn)

    expect(url).toBe('')
    expect(warn).toHaveBeenCalledWith(missingEndpoint)
  })

  it('given two endpoints aliasing each other, when the url is built, then it is empty and a warning is given', () => {
    const warn = vi.fn()

    const url = resolveA(
      [
        { name: 'a', path: '[[b]]' },
        { name: 'b', path: '[[a]]' },
      ],
      warn
    )

    expect(url).toBe('')
    expect(warn).toHaveBeenCalledWith(missingEndpoint)
  })

  it('given a cycle not containing the first endpoint, when the url is built, then it is empty', () => {
    const url = resolveA([
      { name: 'a', path: '[[b]]' },
      { name: 'b', path: '[[c]]' },
      { name: 'c', path: '[[b]]' },
    ])

    expect(url).toBe('')
  })

  it('given a chain of aliases, when the url is built, then the final path is returned', () => {
    const url = resolveA([
      { name: 'a', path: '[[b]]' },
      { name: 'b', path: '[[c]]' },
      { name: 'c', path: '/z' },
    ])

    expect(url).toBe('/z')
  })

  it('given an alias to an unknown endpoint, when the url is built, then it is empty', () => {
    const url = resolveA([{ name: 'a', path: '[[unknown]]' }])

    expect(url).toBe('')
  })

  it('given an alias to an endpoint without a path, when the url is built, then it is empty', () => {
    const url = resolveA([{ name: 'a', path: '[[b]]' }, { name: 'b' }])

    expect(url).toBe('')
  })

  it('given an alias without an endpoint name, when the url is built, then it is empty', () => {
    const url = resolveA([{ name: 'a', path: '[[]]' }, { name: '', path: '/empty' }, { path: '/unnamed' }])

    expect(url).toBe('')
  })
})
