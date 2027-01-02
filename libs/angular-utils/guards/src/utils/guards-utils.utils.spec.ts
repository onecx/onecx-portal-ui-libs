import { RedirectCommand, UrlTree, ActivatedRouteSnapshot } from '@angular/router'
import { BehaviorSubject, EMPTY, of } from 'rxjs'

vi.mock('./logger.utils', () => ({
  createLogger: vi.fn(),
}))

import { createLogger } from './logger.utils'

const guardsUtils = await import('./guards-utils.utils')

const {
  logGuardsDebug,
  executeRouterSyncGuard,
  combineToGuardResult,
  combineToActivateGuardResult,
  combineToBoolean,
  isRedirect,
  resolveToPromise,
  getUrlFromSnapshot,
} = guardsUtils

describe('logGuardsDebug', () => {
  const loggerDebug = vi.fn()

  beforeEach(() => {
    vi.mocked(createLogger).mockReturnValue({
      debug: loggerDebug,
      info: vi.fn(),
      warn: vi.fn(),
      error: vi.fn(),
    } as any)
  })

  it('should log debug information', () => {
    logGuardsDebug('Test message', { key: 'value' })

    expect(loggerDebug).toHaveBeenCalledWith('Guards:', 'Test message', { key: 'value' })
  })
})

describe('executeRouterSyncGuard', () => {
  const loggerDebug = vi.fn()

  beforeEach(() => {
    vi.mocked(createLogger).mockReturnValue({
      debug: loggerDebug,
      info: vi.fn(),
      warn: vi.fn(),
      error: vi.fn(),
    } as any)
  })

  it('should log a message and return true', () => {
    const result = executeRouterSyncGuard()

    expect(loggerDebug).toHaveBeenCalledWith('Guards:', 'Was RouterSync, returning true.')
    expect(result).toBe(true)
  })
})

describe('combineToGuardResult', () => {
  it('should return false if any guard result is false', () => {
    const results = [true, false, true]
    const result = combineToGuardResult(results)
    expect(result).toBe(false)
  })

  it('should return the first UrlTree if any guard result is an UrlTree', () => {
    const mockUrlTree = new UrlTree()
    const results = [true, mockUrlTree, true]
    const result = combineToGuardResult(results)
    expect(result).toBe(mockUrlTree)
  })

  it('should return the first RedirectCommand if any guard result is a RedirectCommand', () => {
    const mockRedirectCommand = new RedirectCommand(new UrlTree())
    const results = [true, mockRedirectCommand, true]
    const result = combineToGuardResult(results)
    expect(result).toBe(mockRedirectCommand)
  })

  it('should return true if all guard results are true', () => {
    const results = [true, true, true]
    const result = combineToGuardResult(results)
    expect(result).toBe(true)
  })
})

describe('combineToActivateGuardResult', () => {
  it('should return false if any guard result is false and no guard redirects', () => {
    const result = combineToActivateGuardResult([true, false, true])
    expect(result).toBe(false)
  })

  it('should return the redirect if guard results contain false and a redirect, independent of the order', () => {
    const mockUrlTree = new UrlTree()
    expect(combineToActivateGuardResult([false, mockUrlTree])).toBe(mockUrlTree)
    expect(combineToActivateGuardResult([mockUrlTree, false])).toBe(mockUrlTree)
  })

  it('should return the first RedirectCommand if any guard result is a RedirectCommand', () => {
    const mockRedirectCommand = new RedirectCommand(new UrlTree())
    const result = combineToActivateGuardResult([true, mockRedirectCommand, new UrlTree()])
    expect(result).toBe(mockRedirectCommand)
  })

  it('should return true if all guard results are true', () => {
    const result = combineToActivateGuardResult([true, true, true])
    expect(result).toBe(true)
  })
})

describe('isRedirect', () => {
  it('should return true for UrlTree and RedirectCommand', () => {
    expect(isRedirect(new UrlTree())).toBe(true)
    expect(isRedirect(new RedirectCommand(new UrlTree()))).toBe(true)
  })

  it('should return false for boolean results', () => {
    expect(isRedirect(true)).toBe(false)
    expect(isRedirect(false)).toBe(false)
  })
})

describe('combineToBoolean', () => {
  it('should return false if any guard result is false', () => {
    const results = [true, false, true]
    const result = combineToBoolean(results)
    expect(result).toBe(false)
  })

  it('should return true if all guard results are true', () => {
    const results = [true, true, true]
    const result = combineToBoolean(results)
    expect(result).toBe(true)
  })
})

describe('resolveToPromise', () => {
  it('should resolve a Promise directly', async () => {
    const mockPromise = Promise.resolve(true)
    const result = await resolveToPromise(mockPromise)
    expect(result).toBe(true)
  })

  it('should resolve an Observable to a Promise', async () => {
    const mockObservable = of(true)
    const result = await resolveToPromise(mockObservable)
    expect(result).toBe(true)
  })

  it('should resolve a plain value to a Promise', async () => {
    const mockValue = true
    const result = await resolveToPromise(mockValue)
    expect(result).toBe(true)
  })

  it('given an observable that never completes, when resolved, then its value is returned', async () => {
    const neverCompleting = new BehaviorSubject(true)

    await expect(resolveToPromise(neverCompleting)).resolves.toBe(true)
  })

  it.each([
    [true, false],
    [false, true],
  ])('given an observable emitting %s then %s, when resolved, then the first value decides', async (first, second) => {
    await expect(resolveToPromise(of(first, second))).resolves.toBe(first)
  })

  it('given an observable that completes without a value, when resolved, then the promise rejects', async () => {
    await expect(resolveToPromise(EMPTY)).rejects.toThrow()
  })
})

describe('getUrlFromSnapshot', () => {
  it('should return the full URL from a nested ActivatedRouteSnapshot', () => {
    const childRoute = {
      url: [{ path: 'child' }],
      parent: null,
    } as unknown as ActivatedRouteSnapshot

    const parentRoute = {
      url: [{ path: 'parent' }],
      parent: null,
    } as unknown as ActivatedRouteSnapshot

    ;(childRoute as any).parent = parentRoute

    const result = getUrlFromSnapshot(childRoute)
    expect(result).toBe('parent/child')
  })

  it('should return the URL from a single ActivatedRouteSnapshot', () => {
    const route = {
      url: [{ path: 'single' }],
      parent: null,
    } as unknown as ActivatedRouteSnapshot

    const result = getUrlFromSnapshot(route)
    expect(result).toBe('single')
  })

  it('should return an empty string if the route has no URL segments', () => {
    const route = {
      url: [],
      parent: null,
    } as unknown as ActivatedRouteSnapshot

    const result = getUrlFromSnapshot(route)
    expect(result).toBe('')
  })
})
