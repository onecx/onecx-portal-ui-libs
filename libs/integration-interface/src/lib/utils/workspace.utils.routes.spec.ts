/**
 * @vitest-environment jsdom
 */
import { Topic } from '@onecx/accelerator'
import { CurrentWorkspaceTopic } from '../topics/current-workspace/v1/current-workspace.topic'
import type { Route } from '../topics/current-workspace/v1/route.model'
import type { Workspace } from '../topics/current-workspace/v1/workspace.model'
import {
  constructBaseUrlFromWorkspace,
  constructRouteUrl,
  doesUrlExistForWorkspace,
  filterRouteFromList,
} from './workspace.utils'

const salesRoute: Route = {
  appId: 'sales-ui',
  productName: 'sales',
  baseUrl: 'http://host/sales/',
  endpoints: [
    { name: 'relative', path: 'orders' },
    { name: 'absolute', path: '/orders' },
    { name: 'empty', path: '' },
    { name: 'bare' },
  ],
}

const workspaceWith = (...routes: Route[]): Workspace => ({
  baseUrl: 'http://host/',
  workspaceName: 'test',
  portalName: 'test',
  microfrontendRegistrations: [],
  routes,
})

const salesUrl = (route: Route, endpointName?: string) =>
  constructRouteUrl(workspaceWith(route), 'sales-ui', 'sales', endpointName)

describe('workspace route helpers', () => {
  const topics: Array<{ destroy(): void }> = []

  function createTopic<T extends { destroy(): void }>(topic: T): T {
    topics.push(topic)
    return topic
  }

  afterEach(() => {
    topics.splice(0).forEach((topic) => topic.destroy())
  })

  describe('constructBaseUrlFromWorkspace', () => {
    it('given a workspace with a base URL, when it is built, then the base URL is returned', () => {
      expect(constructBaseUrlFromWorkspace(workspaceWith(), vi.fn())).toBe('http://host/')
    })

    // Outside the typed contract: the workspace comes from another application, which may leave the base URL out.
    it('given a peer publishes a workspace without base URL, when it is built, then it is empty', async () => {
      const urls: string[] = []
      createTopic(new CurrentWorkspaceTopic()).subscribe((workspace) =>
        urls.push(constructBaseUrlFromWorkspace(workspace, vi.fn()))
      )
      const peer = createTopic(new Topic<Omit<Workspace, 'baseUrl'>>('currentPortal', 1))

      await peer.publish({ workspaceName: 'test', portalName: 'test', microfrontendRegistrations: [] })

      await vi.waitFor(() => expect(urls).toStrictEqual(['']))
    })
  })

  describe('constructRouteUrl', () => {
    it.each(['relative', 'absolute'])(
      'given a route base URL with trailing slash and a %s path, when built, then one slash joins them',
      (endpointName) => {
        expect(salesUrl(salesRoute, endpointName)).toBe('http://host/sales/orders')
      }
    )

    it('given a route base URL without trailing slash, when built, then one slash joins base and path', () => {
      const url = salesUrl({ ...salesRoute, baseUrl: 'http://host/sales' }, 'relative')

      expect(url).toBe('http://host/sales/orders')
    })

    it('given no endpoint name, when built, then the route base URL is returned', () => {
      expect(salesUrl(salesRoute)).toBe('http://host/sales/')
    })

    it.each(['unknown', 'empty', 'bare'])(
      'given the endpoint "%s" has no usable path, when built, then the route base URL stays unchanged',
      (endpointName) => {
        const url = salesUrl({ ...salesRoute, baseUrl: 'http://host/sales' }, endpointName)

        expect(url).toBe('http://host/sales')
      }
    )

    it('given an unnamed endpoint and no endpoint name, when built, then the route base URL is returned', () => {
      const url = salesUrl({ ...salesRoute, endpoints: [{ path: '/unnamed' }] })

      expect(url).toBe('http://host/sales/')
    })

    it.each([undefined, ''])(
      'given the route base URL is "%s", when built, then the workspace base URL is used',
      (baseUrl) => {
        expect(salesUrl({ ...salesRoute, baseUrl }, 'absolute')).toBe('http://host/orders')
      }
    )

    it('given no route for the app, when built, then the workspace base URL is returned', () => {
      const url = constructRouteUrl(workspaceWith(salesRoute), 'other-ui', 'sales', 'relative')

      expect(url).toBe('http://host/')
    })
  })

  describe('doesUrlExistForWorkspace', () => {
    const exists = (route: Route, endpointName?: string) =>
      doesUrlExistForWorkspace(workspaceWith(route), 'sales', 'sales-ui', endpointName)

    it.each([undefined, '', 'relative'])(
      'given a route with base URL and endpoints, when "%s" is checked, then it exists',
      (endpointName) => {
        expect(exists(salesRoute, endpointName)).toBe(true)
      }
    )

    it.each(['unknown', 'empty', 'bare'])(
      'given the endpoint "%s" has no usable path, when checked, then it does not exist',
      (endpointName) => {
        expect(exists(salesRoute, endpointName)).toBe(false)
      }
    )

    it.each([undefined, ''])('given the route base URL is "%s", when checked, then it does not exist', (baseUrl) => {
      expect(exists({ ...salesRoute, baseUrl })).toBe(false)
    })

    it.each([undefined, []])('given a route with endpoints %s, when one is checked, then it is false', (endpoints) => {
      expect(exists({ ...salesRoute, endpoints }, 'relative')).toBe(false)
    })

    it.each([undefined, 'relative'])(
      'given no route for the app id, when endpoint "%s" is checked, then it does not exist',
      (endpointName) => {
        const result = doesUrlExistForWorkspace(workspaceWith(salesRoute), 'sales', 'other-ui', endpointName)

        expect(result).toBe(false)
      }
    )

    it('given a workspace without routes, when checked, then it does not exist', () => {
      const workspace: Workspace = { ...workspaceWith(), routes: undefined }

      expect(doesUrlExistForWorkspace(workspace, 'sales', 'sales-ui')).toBe(false)
    })
  })

  describe('filterRouteFromList', () => {
    const otherProduct: Route = { appId: 'sales-ui', productName: 'crm' }
    const otherApp: Route = { appId: 'sales-bff', productName: 'sales' }

    it('given routes of several products, when filtered, then only the route of product and app is returned', () => {
      const route = filterRouteFromList([otherProduct, otherApp, salesRoute], 'sales-ui', 'sales', vi.fn())

      expect(route).toBe(salesRoute)
    })

    it('given two routes of one product and app, when filtered, then the first one is returned', () => {
      const route = filterRouteFromList([salesRoute, { ...salesRoute }], 'sales-ui', 'sales', vi.fn())

      expect(route).toBe(salesRoute)
    })

    it.each([undefined, [], [otherProduct, otherApp]])(
      'given the routes %j without a match, when filtered, then undefined is returned',
      (routes) => {
        expect(filterRouteFromList(routes, 'sales-ui', 'sales', vi.fn())).toBeUndefined()
      }
    )
  })
})
