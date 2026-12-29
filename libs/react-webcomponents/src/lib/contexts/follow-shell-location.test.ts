// react-router reads TextEncoder at load time, and jsdom does not provide it.
import { TextDecoder, TextEncoder } from 'node:util'
Object.assign(globalThis, { TextDecoder, TextEncoder })

import type { Location } from 'react-router'
import { followShellLocation } from './follow-shell-location'
import type { SyncedShellGuard } from './syncedNavigation'

const from = { pathname: '/app/list', search: '', hash: '', state: null, key: 'a' } as Location
const to = { pathname: '/app/edit', search: '', hash: '', state: null, key: 'b' } as Location

function options(overrides: Partial<Parameters<typeof followShellLocation>[0]> = {}) {
  return {
    from,
    to,
    guards: [] as SyncedShellGuard[],
    redirectBasePath: '/app',
    redirectTrail: [] as string[],
    isCurrent: () => true,
    apply: jest.fn(),
    redirect: jest.fn(() => Promise.resolve('applied')),
    reject: jest.fn(),
    onError: jest.fn(),
    ...overrides,
  }
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('followShellLocation', () => {
  it('given a redirect loop through the current target, rejects without applying', () => {
    const opts = options({ redirectTrail: ['/app/edit'] })

    followShellLocation(opts)

    expect(opts.reject).toHaveBeenCalledTimes(1)
    expect(opts.apply).not.toHaveBeenCalled()
  })

  it('given ordinary guard denials, still applies the Shell location', async () => {
    const opts = options({ guards: [() => Promise.resolve(false)] })

    followShellLocation(opts)
    await flush()

    expect(opts.apply).toHaveBeenCalledTimes(1)
    expect(opts.reject).not.toHaveBeenCalled()
  })

  it('given a guard redirect inside the app base, redirects with the extended trail', async () => {
    const opts = options({ guards: [() => Promise.resolve({ redirectTo: '/app/login' })] })

    followShellLocation(opts)
    await flush()

    expect(opts.redirect).toHaveBeenCalledWith('/app/login', ['/app/edit'])
    expect(opts.apply).not.toHaveBeenCalled()
  })

  it('given a guard redirect outside the app base, rejects instead of redirecting', async () => {
    const opts = options({ guards: [() => Promise.resolve({ redirectTo: '/other/login' })] })

    followShellLocation(opts)
    await flush()

    expect(opts.redirect).not.toHaveBeenCalled()
    expect(opts.reject).toHaveBeenCalledTimes(1)
  })

  it('given a failing guard, rejects and reports the error', async () => {
    const error = new Error('guard failed')
    const opts = options({
      guards: [
        () => {
          throw error
        },
      ],
    })

    followShellLocation(opts)
    await flush()

    expect(opts.reject).toHaveBeenCalledTimes(1)
    expect(opts.onError).toHaveBeenCalledWith(error)
  })

  it('given a guard result arriving after the request became stale, does nothing', async () => {
    const opts = options({
      guards: [() => Promise.resolve(true)],
      isCurrent: () => false,
    })

    followShellLocation(opts)
    await flush()

    expect(opts.apply).not.toHaveBeenCalled()
    expect(opts.reject).not.toHaveBeenCalled()
  })

  it('given a guard failure after the request became stale, does not reject or report it', async () => {
    const opts = options({
      guards: [
        () => {
          throw new Error('guard failed')
        },
      ],
      isCurrent: () => false,
    })

    followShellLocation(opts)
    await flush()

    expect(opts.reject).not.toHaveBeenCalled()
    expect(opts.onError).not.toHaveBeenCalled()
  })
})
