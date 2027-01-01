/**
 * @vitest-environment jsdom
 */

import { cleanup, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { ConfigurationProvider, useConfiguration, type LibConfig } from './configurationContext'

const localOnly: LibConfig = {
  appId: 'test-app',
  portalId: 'test-portal',
  skipRemoteConfigLoad: true,
  remoteConfigURL: 'custom/env.json',
}
const remote: LibConfig = { ...localOnly, skipRemoteConfigLoad: false }

const published = {
  appId: 'test-app',
  portalId: 'test-portal',
  skipRemoteConfigLoad: 'false',
  remoteConfigURL: 'custom/env.json',
}

const respondWith = (body: Record<string, string>) =>
  vi.fn((_url: string) => Promise.resolve(new Response(JSON.stringify(body))))

function renderProvider(defaultConfig?: LibConfig) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <ConfigurationProvider defaultConfig={defaultConfig}>{children}</ConfigurationProvider>
  )
  return renderHook(() => useConfiguration(), { wrapper }).result
}

afterEach(async () => {
  cleanup()
  // The provider destroys its topic one tick after the unmount.
  await new Promise<void>((resolve) => setTimeout(resolve, 0))
  vi.unstubAllGlobals()
})

describe('ConfigurationProvider without remote load', () => {
  it('given skipRemoteConfigLoad, when mounted, then the defaults are published', async () => {
    const result = renderProvider(localOnly)

    await vi.waitFor(() => expect(result.current.config).toEqual({ ...published, skipRemoteConfigLoad: 'true' }))
  })

  it('given skipRemoteConfigLoad, when init is called, then it resolves true', async () => {
    const result = renderProvider(localOnly)

    await expect(result.current.init()).resolves.toBe(true)
  })

  it('given skipRemoteConfigLoad, when init finishes, then no remote configuration was fetched', async () => {
    const fetchConfig = respondWith({})
    vi.stubGlobal('fetch', fetchConfig)
    const result = renderProvider(localOnly)

    await result.current.init()

    expect(fetchConfig).not.toHaveBeenCalled()
  })

  it('given an inlined configuration, when mounted, then it is published over the defaults', async () => {
    vi.stubGlobal('APP_CONFIG', { portalId: 'inlined-portal' })

    const result = renderProvider(remote)

    await vi.waitFor(() => expect(result.current.config).toEqual({ ...published, portalId: 'inlined-portal' }))
  })
})

describe('ConfigurationProvider with a changed default config', () => {
  it('given new defaults after the mount, when init is called, then the new defaults are published', async () => {
    let defaultConfig = localOnly
    const wrapper = ({ children }: { children: ReactNode }) => (
      <ConfigurationProvider defaultConfig={defaultConfig}>{children}</ConfigurationProvider>
    )
    const { result, rerender } = renderHook(() => useConfiguration(), { wrapper })
    defaultConfig = { ...localOnly, appId: 'other-app' }
    rerender()

    await result.current.init()

    await vi.waitFor(() => expect(result.current.config).toMatchObject({ appId: 'other-app' }))
  })
})

describe('ConfigurationProvider with remote load', () => {
  it('given a remote configuration, when mounted, then its values override the defaults', async () => {
    vi.stubGlobal('fetch', respondWith({ portalId: 'remote-portal' }))

    const result = renderProvider(remote)

    await vi.waitFor(() => expect(result.current.config).toEqual({ ...published, portalId: 'remote-portal' }))
  })

  it('given no default config, when mounted, then assets/env.json is fetched', async () => {
    const fetchConfig = respondWith({})
    vi.stubGlobal('fetch', fetchConfig)

    renderProvider()

    await vi.waitFor(() => expect(fetchConfig).toHaveBeenCalledWith('assets/env.json'))
  })

  it('given no default config, when mounted, then the library defaults are published', async () => {
    vi.stubGlobal('fetch', respondWith({}))

    const result = renderProvider()

    await vi.waitFor(() =>
      expect(result.current.config).toEqual({
        ...published,
        appId: '',
        portalId: '',
        remoteConfigURL: 'assets/env.json',
      })
    )
  })
})

describe('ConfigurationProvider failures', () => {
  it('given a failing remote fetch, when mounted, then the defaults are published', async () => {
    vi.stubGlobal('fetch', () => Promise.reject(new Error('offline')))

    const result = renderProvider(remote)

    await vi.waitFor(() => expect(result.current.config).toEqual(published))
  })

  it('given a failing remote fetch, when init is called, then it resolves true', async () => {
    vi.stubGlobal('fetch', () => Promise.reject(new Error('offline')))
    const result = renderProvider(remote)

    await expect(result.current.init()).resolves.toBe(true)
  })

  it('given a fetch replaced by the host that throws, when mounted, then the defaults are published', async () => {
    vi.stubGlobal('fetch', () => {
      throw new Error('blocked by the host application')
    })

    const result = renderProvider(remote)

    await vi.waitFor(() => expect(result.current.config).toEqual(published))
  })

  it('given an inlined configuration that cannot be sent, when init is called, then it resolves false', async () => {
    // A host page can put a function into its inlined configuration; a topic message cannot carry it.
    vi.stubGlobal('APP_CONFIG', { onLoad: () => undefined })
    const result = renderProvider(localOnly)

    await expect(result.current.init()).resolves.toBe(false)
  })
})
