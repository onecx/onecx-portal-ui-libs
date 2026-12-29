// react-router reads TextEncoder at load time, and jsdom does not provide it.
import { TextDecoder, TextEncoder } from 'node:util'
Object.assign(globalThis, { TextDecoder, TextEncoder })
import { NavigationActivity } from './navigation-activity'
import {
  completeImmediateNavigation,
  resolveGuardedNavigation,
  startGuardedNavigation,
} from './guarded-navigation'
import type { SyncedNavigationGuard, SyncedNavigationRequest } from './syncedNavigation'

const request: SyncedNavigationRequest = {
  action: 'push',
  from: { pathname: '/app/start', search: '', hash: '', state: null, key: 'start' },
  to: { pathname: '/app/target', search: '', hash: '', state: null, key: '' },
}

const encode = (url: string) => {
  const parsed = new URL(url, 'http://localhost')
  return { pathname: parsed.pathname, search: parsed.search, hash: parsed.hash }
}

describe('startGuardedNavigation', () => {
  it('given the request cannot be read, denies the pending navigation, releases the hold and rethrows', async () => {
    const activity = new NavigationActivity()
    const pending = activity.start()
    const release = jest.fn()
    const failure = new Error('request unavailable')

    expect(() =>
      startGuardedNavigation({
        activity,
        pending,
        release,
        onError: jest.fn(),
        request: () => {
          throw failure
        },
        guards: [],
        appBasePath: '/app',
        isCurrent: () => true,
        encode,
        write: jest.fn(),
      })
    ).toThrow(failure)

    await expect(pending.result).resolves.toBe('denied')
    expect(release).toHaveBeenCalledTimes(1)
  })
})

describe('completeImmediateNavigation', () => {
  it('given the unguarded write is refused, denies the pending navigation and releases the hold', async () => {
    const activity = new NavigationActivity()
    const pending = activity.start()
    const release = jest.fn()

    completeImmediateNavigation({ activity, pending, release, write: () => false })

    await expect(pending.result).resolves.toBe('denied')
    expect(release).toHaveBeenCalled()
  })
})

describe('resolveGuardedNavigation', () => {
  it('given a guard redirects outside the app base, fails closed without a target', async () => {
    const guard = jest.fn<ReturnType<SyncedNavigationGuard>, Parameters<SyncedNavigationGuard>>(() => ({
      redirectTo: '/elsewhere/page',
    }))

    await expect(
      resolveGuardedNavigation({
        request,
        guards: [guard],
        appBasePath: '/app',
        isCurrent: () => true,
        encode,
      })
    ).resolves.toBeUndefined()
    expect(guard).toHaveBeenCalledTimes(1)
  })

  it('given the navigation was superseded before guards run, resolves without a target', async () => {
    const guard = jest.fn(() => true)

    await expect(
      resolveGuardedNavigation({
        request,
        guards: [guard],
        appBasePath: '/app',
        isCurrent: () => false,
        encode,
      })
    ).resolves.toBeUndefined()
    expect(guard).not.toHaveBeenCalled()
  })

  it('given a guard redirects forever, gives up after the redirect limit without a target', async () => {
    let step = 0
    const endlessRedirect: SyncedNavigationGuard = () => ({ redirectTo: `/app/step-${++step}` })

    await expect(
      resolveGuardedNavigation({
        request,
        guards: [endlessRedirect],
        appBasePath: '/app',
        isCurrent: () => true,
        encode,
      })
    ).resolves.toBeUndefined()
    expect(step).toBe(16)
  })
})
