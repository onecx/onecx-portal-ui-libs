import { Route, UrlSegment, UrlSegmentGroup } from '@angular/router'
import { baseHrefSegmentAmount, getBaseHrefOfRoute, sliceBaseHref, startsWith } from './webcomponent-router.utils'

function routeWithBaseHref(baseHref: string): Route {
  return { data: { mfeInfo: { baseHref } } }
}

function toSegments(url: string): UrlSegment[] {
  return url.split('/').map((path) => new UrlSegment(path, {}))
}

function match(prefix: string, baseHref: string, url: string) {
  const segments = toSegments(url)
  const result = startsWith(prefix)(segments, new UrlSegmentGroup(segments, {}), routeWithBaseHref(baseHref))
  return result && result.consumed.map((segment) => segment.path)
}

describe('startsWith', () => {
  it.each([
    { prefix: 'users', base: '/admin/', url: 'admin/users/42', consumed: ['admin', 'users'] },
    { prefix: 'list', base: '/a/b/', url: 'a/b/list', consumed: ['a', 'b', 'list'] },
    { prefix: 'a/b', base: '/x/', url: 'x/a/b/c', consumed: ['x', 'a', 'b'] },
    { prefix: 'a/b/', base: '/x/', url: 'x/a/b/c', consumed: ['x', 'a', 'b'] },
    { prefix: '', base: '/admin/', url: 'admin/users', consumed: ['admin'] },
  ])('given prefix "$prefix" and base href $base, when $url is matched, then $consumed is consumed', (scenario) => {
    expect(match(scenario.prefix, scenario.base, scenario.url)).toEqual(scenario.consumed)
  })

  it.each([{ url: 'other/users' }, { url: 'admin/roles' }, { url: 'users' }])(
    'given prefix "users" below /admin/, when $url is matched, then the route does not claim it',
    ({ url }) => {
      expect(match('users', '/admin/', url)).toBeNull()
    }
  )
})

describe('base href helpers', () => {
  it('given a route of a micro frontend, when its base href is read, then the base href is returned', () => {
    expect(getBaseHrefOfRoute(routeWithBaseHref('/admin/'))).toBe('/admin/')
  })

  it.each<Route>([{}, { data: {} }])(
    'given the route %j without micro frontend info, when its base href is read, then reading does not fail',
    (route) => {
      expect(() => getBaseHrefOfRoute(route)).not.toThrow()
    }
  )

  it('given a base href of two segments, when it is sliced off a URL, then the rest remains', () => {
    const rest = sliceBaseHref(routeWithBaseHref('/a/b/'), toSegments('a/b/list/1'))

    expect(rest.map((segment) => segment.path)).toEqual(['list', '1'])
  })

  it('given a URL of five segments and three after slicing, when the base href segments are counted, then it is two', () => {
    const url = toSegments('a/b/c/d/e')

    expect(baseHrefSegmentAmount(url, url.slice(2))).toBe(2)
  })
})
