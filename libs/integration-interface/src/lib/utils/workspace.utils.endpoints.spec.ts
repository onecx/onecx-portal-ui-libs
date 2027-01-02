import type { Endpoint } from '../topics/current-workspace/v1/endpoint.model'
import type { Route } from '../topics/current-workspace/v1/route.model'
import { constructEndpointUrl, dissolveEndpoint, fillParamsForPath, getStringFromUnknown } from './workspace.utils'

const user: Endpoint = { name: 'user', path: '/users/{id}' }
const endpoints: Endpoint[] = [user, { name: 'alias', path: '[[user]]' }, { name: 'list', path: '/users' }]
const route: Route = { endpoints }

describe('workspace endpoint helpers', () => {
  describe('constructEndpointUrl', () => {
    it('given an endpoint with a parameter, when built with its value, then the path is filled', () => {
      expect(constructEndpointUrl(route, 'user', { id: '5' })).toBe('/users/5')
    })

    it('given an endpoint without parameters, when built without values, then its path is returned', () => {
      expect(constructEndpointUrl(route, 'list', undefined)).toBe('/users')
    })

    it.each([undefined, {}, { other: '5' }])(
      'given a parameter without value in %j, when built, then the url is empty',
      (parameters) => {
        expect(constructEndpointUrl(route, 'user', parameters)).toBe('')
      }
    )

    it('given an unknown endpoint, when built, then the url is empty', () => {
      expect(constructEndpointUrl(route, 'unknown', {})).toBe('')
    })

    it('given an endpoint without a path, when built, then the url is empty', () => {
      expect(constructEndpointUrl({ endpoints: [{ name: 'bare' }] }, 'bare', {})).toBe('')
    })

    it('given a route without endpoints, when built, then the url is empty', () => {
      expect(constructEndpointUrl({}, 'user', {})).toBe('')
    })
  })

  describe('dissolveEndpoint', () => {
    it.each(['user', 'alias'])('given the name "%s", when dissolved, then the endpoint is returned', (name) => {
      expect(dissolveEndpoint(name, endpoints)).toBe(user)
    })

    it('given an unknown name, when dissolved, then undefined is returned', () => {
      expect(dissolveEndpoint('unknown', endpoints)).toBeUndefined()
    })
  })

  describe('fillParamsForPath', () => {
    it('given values for all parameters, when filled, then they replace the placeholders', () => {
      const path = fillParamsForPath('/users/{id}/orders/{order}', { id: 'u1', order: 7 }, vi.fn())

      expect(path).toBe('/users/u1/orders/7')
    })

    it.each([undefined, null, ''])('given the value %s for a parameter, when filled, then it is empty', (id) => {
      expect(fillParamsForPath('/users/{id}', { id }, vi.fn())).toBe('')
    })
  })

  describe('getStringFromUnknown', () => {
    it.each([
      ['abc', 'abc'],
      [5, '5'],
      [0, '0'],
      [false, 'false'],
      [null, ''],
      [undefined, ''],
    ])('given the value %s, when converted, then "%s" is returned', (value, expected) => {
      expect(getStringFromUnknown(value)).toBe(expected)
    })
  })
})
