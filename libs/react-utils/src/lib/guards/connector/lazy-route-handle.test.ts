import type { ActivationRouteMatch } from './route-activation.model'
import { LazyRouteHandleResolver } from './lazy-route-handle'

type Route = ActivationRouteMatch['route']

const asRoute = (route: Record<string, unknown>): Route => route as unknown as Route

describe('LazyRouteHandleResolver', () => {
  it('returns an eager handle without loading anything', async () => {
    const lazy = jest.fn()
    const handle = { onecx: {} }

    await expect(new LazyRouteHandleResolver().resolve(asRoute({ handle, lazy }))).resolves.toBe(handle)
    expect(lazy).not.toHaveBeenCalled()
  })

  it('resolves the handle of the module returned by a lazy route function', async () => {
    const handle = { title: 'orders' }
    const route = asRoute({ lazy: async () => ({ handle }) })

    await expect(new LazyRouteHandleResolver().resolve(route)).resolves.toBe(handle)
  })

  it('loads a lazy route function once while its declaration is unchanged', async () => {
    const lazy = jest.fn(async () => ({ handle: 'loaded' }))
    const route = asRoute({ lazy })
    const resolver = new LazyRouteHandleResolver()

    await expect(resolver.resolve(route)).resolves.toBe('loaded')
    await expect(resolver.resolve(route)).resolves.toBe('loaded')
    expect(lazy).toHaveBeenCalledTimes(1)
  })

  it('reloads when the lazy declaration on the same route object has changed', async () => {
    const route = asRoute({ lazy: async () => ({ handle: 'first' }) })
    const resolver = new LazyRouteHandleResolver()
    await expect(resolver.resolve(route)).resolves.toBe('first')

    route.lazy = async () => ({ handle: 'second' })

    await expect(resolver.resolve(route)).resolves.toBe('second')
  })

  it('rejects when a lazy route function resolves to a non-object', async () => {
    const resolver = new LazyRouteHandleResolver()

    await expect(resolver.resolve(asRoute({ lazy: async () => 'not a module' }))).rejects.toThrow(
      'Lazy route did not resolve to a route object.'
    )
  })

  it('retries a failed lazy load on the next check', async () => {
    const lazy = jest.fn().mockRejectedValueOnce(new Error('chunk failed')).mockResolvedValueOnce({ handle: 'ok' })
    const route = asRoute({ lazy })
    const resolver = new LazyRouteHandleResolver()

    await expect(resolver.resolve(route)).rejects.toThrow('chunk failed')
    await expect(resolver.resolve(route)).resolves.toBe('ok')
    expect(lazy).toHaveBeenCalledTimes(2)
  })

  it('keeps a newer lazy load when an older declaration fails afterwards', async () => {
    let failFirst: (error: Error) => void = () => undefined
    const route = asRoute({ lazy: () => new Promise((_resolve, reject) => (failFirst = reject)) })
    const resolver = new LazyRouteHandleResolver()
    const stale = resolver.resolve(route)
    route.lazy = async () => ({ handle: 'second' })
    await expect(resolver.resolve(route)).resolves.toBe('second')

    failFirst(new Error('old module failed'))

    await expect(stale).rejects.toThrow('old module failed')
    await expect(resolver.resolve(route)).resolves.toBe('second')
  })

  it('resolves undefined for a lazy object declaring no handle', async () => {
    await expect(new LazyRouteHandleResolver().resolve(asRoute({ lazy: {} }))).resolves.toBeUndefined()
  })

  it('calls the handle loader of a lazy object', async () => {
    const handle = jest.fn(async () => 'from loader')

    await expect(new LazyRouteHandleResolver().resolve(asRoute({ lazy: { handle } }))).resolves.toBe('from loader')
  })

  it('rejects a lazy object whose handle loader is not a function', async () => {
    await expect(new LazyRouteHandleResolver().resolve(asRoute({ lazy: { handle: 'nope' } }))).rejects.toThrow(
      'Invalid lazy route handle loader.'
    )
  })

  it('rejects a lazy declaration that is neither a function nor an object', async () => {
    await expect(new LazyRouteHandleResolver().resolve(asRoute({ lazy: 'nope' }))).rejects.toThrow(
      'Invalid lazy route declaration.'
    )
  })
})
