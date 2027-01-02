import { GuardsGatherer } from './guards-gatherer'

describe('GuardsGatherer gather request', () => {
  const gatherer = new GuardsGatherer(vi.fn())

  afterEach(() => {
    gatherer.deactivate()
  })

  it('given an active gatherer, when a request is gathered, then the request object is unchanged', () => {
    gatherer.activate()
    const request = { url: 'a/' }

    gatherer.gather(request)

    expect(request).toEqual({ url: 'a/' })
  })

  it('given an inactive gatherer, when a request is gathered, then it throws not active', () => {
    expect(() => gatherer.gather({ url: 'a/' })).toThrow('Guards gatherer is not active')
  })
})
