import type { ActivationRouteMatch } from './route-activation.model'

interface CachedHandle {
  lazy: unknown
  result: Promise<unknown>
}

/** Resolves lazy route handles once without mutating React Router's route objects. */
export class LazyRouteHandleResolver {
  private readonly cache = new WeakMap<object, CachedHandle>()

  /** Returns the eager handle or resolves the lazy handle, retrying failed loads on the next check. */
  resolve(route: ActivationRouteMatch['route']): Promise<unknown> {
    if (route.handle !== undefined || !route.lazy) return Promise.resolve(route.handle)
    const cached = this.cache.get(route)
    if (cached?.lazy === route.lazy) return cached.result
    const lazy = route.lazy
    const result = readLazyHandle(lazy).catch((error: unknown) => {
      if (this.cache.get(route)?.result === result) this.cache.delete(route)
      throw error
    })
    this.cache.set(route, { lazy, result })
    return result
  }
}

async function readLazyHandle(lazy: unknown): Promise<unknown> {
  if (typeof lazy === 'function') {
    const module: unknown = await lazy()
    if (!isRecord(module)) throw new Error('Lazy route did not resolve to a route object.')
    return module.handle
  }
  if (!isRecord(lazy)) throw new Error('Invalid lazy route declaration.')
  if (lazy.handle === undefined) return undefined
  if (typeof lazy.handle !== 'function') throw new Error('Invalid lazy route handle loader.')
  return lazy.handle()
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
