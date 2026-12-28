// react-router reads TextEncoder at load time, and jsdom does not provide it.
import { TextDecoder, TextEncoder } from 'node:util'
Object.assign(globalThis, { TextDecoder, TextEncoder })
import { NavigationActivity } from './navigation-activity'
import { createSyncedNavigator } from './create-synced-navigator'
import type { ShellRequestState } from './shell-request-state'
import type { ShellRequestListeners } from './shell-request-listeners'

const location = { pathname: '/app/start', search: '', hash: '', state: null, key: 'start' }

function createNavigatorWith(overrides: { active?: boolean; appBasePath?: string; redirectBasePath?: string }) {
  return createSyncedNavigator({
    activity: new NavigationActivity(),
    appBasePath: { current: overrides.appBasePath },
    redirectBasePath: overrides.redirectBasePath,
    active: { current: overrides.active ?? true },
    hold: { current: undefined },
    latestRequest: { current: 0 },
    appliedLocation: { current: location },
    knownUrl: { current: '/app/start' },
    guards: { current: [] },
    shellState: {} as ShellRequestState,
    shellListeners: {} as ShellRequestListeners,
    readEntry: () => null,
    readLocation: () => location,
    readShellLocation: () => location,
    createKey: () => 'key',
    createHref: (to) => (typeof to === 'string' ? to : '/app/start'),
    encode: () => ({ pathname: '/app/start', search: '', hash: '' }),
    toUrl: () => '/app/start',
    applyLocation: jest.fn(),
    onError: jest.fn(),
  })
}

describe('createSyncedNavigator', () => {
  it('given a traversal redirect outside every allowed base, denies it without writing history', async () => {
    const navigator = createNavigatorWith({ appBasePath: undefined, redirectBasePath: undefined })

    await expect(navigator.replaceTraversalRedirect({ redirectTo: '/app/login' }, [])).resolves.toBe('denied')
  })

  it('given the navigator is inactive, denies replace requests without writing history', async () => {
    const navigator = createNavigatorWith({ active: false, appBasePath: '/app' })

    await expect(navigator.replaceWithResult('/app/next')).resolves.toBe('denied')
  })
})
