// react-router reads TextEncoder at load time, and jsdom does not provide it.
import { TextDecoder, TextEncoder } from 'node:util'
Object.assign(globalThis, { TextDecoder, TextEncoder })
import { createNavigationApi, type NavigationApiOptions } from './navigation-api'

describe('createNavigationApi browser traversal subscriptions', () => {
  it('given a listener, registers it on subscribe and removes it on unsubscribe', () => {
    const traversalListeners: NavigationApiOptions['traversalListeners'] = { current: [] }
    const api = createNavigationApi({
      entrypoint: undefined,
      appBasePath: '/app',
      redirectBasePath: undefined,
      navigator: {} as NavigationApiOptions['navigator'],
      guards: { current: [] },
      listeners: { current: [] },
      traversalListeners,
      shellGuards: { current: [] },
      shellRequestListeners: {} as NavigationApiOptions['shellRequestListeners'],
    })

    const unsubscribe = api.subscribeBrowserTraversals?.(jest.fn())
    expect(traversalListeners.current).toHaveLength(1)

    unsubscribe?.()
    expect(traversalListeners.current).toHaveLength(0)
  })
})
