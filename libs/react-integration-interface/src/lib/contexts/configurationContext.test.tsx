/**
 * @vitest-environment jsdom
 */

import { Topic } from '@onecx/accelerator'
import { ConfigurationTopic, type Config } from '@onecx/integration-interface'
import { cleanup, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { Subject } from 'rxjs'
import { CONFIG_KEY } from '../model/config-key.model'
import { ConfigurationProvider, useConfiguration, type LibConfig } from './configurationContext'

const defaults: LibConfig = {
  appId: 'test-app',
  portalId: 'test-portal',
  skipRemoteConfigLoad: true,
  remoteConfigURL: 'custom/env.json',
}

const wrapper = ({ children }: { children: ReactNode }) => (
  <ConfigurationProvider defaultConfig={defaults}>{children}</ConfigurationProvider>
)

/** Renders the hook and waits until the provider has published its first configuration. */
async function renderPublished() {
  const { result } = renderHook(() => useConfiguration(), { wrapper })
  await vi.waitFor(() => expect(result.current.config).not.toBeNull())
  return result
}

afterEach(async () => {
  cleanup()
  // The provider destroys its topic one tick after the unmount.
  await new Promise<void>((resolve) => setTimeout(resolve, 0))
  vi.restoreAllMocks()
})

describe('useConfiguration', () => {
  it('given no provider, when the hook is rendered, then it throws', () => {
    expect(() => renderHook(() => useConfiguration())).toThrow(
      'useConfiguration must be used within a ConfigurationProvider'
    )
  })

  it('given a mounted provider, when the configuration is published, then isInitialized resolves', async () => {
    const { result } = renderHook(() => useConfiguration(), { wrapper })

    await expect(result.current.isInitialized).resolves.toBeUndefined()
  })

  it('given a published configuration, when config$ is subscribed, then it emits that configuration', async () => {
    const result = await renderPublished()
    const received: Config[] = []

    const subscription = result.current.config$.subscribe((config) => received.push(config))

    await vi.waitFor(() => expect(received).toEqual([result.current.config]))
    subscription.unsubscribe()
  })

  it('given a published configuration, when getConfig is called, then it returns the configuration', async () => {
    const result = await renderPublished()

    await expect(result.current.getConfig()).resolves.toMatchObject({ appId: 'test-app', portalId: 'test-portal' })
  })
})

describe('ConfigurationProvider with an empty configuration of another application', () => {
  // Out of contract, source: another application that publishes the configuration topic without data.
  const foreign: Topic<undefined>[] = []

  async function publishEmptyConfiguration() {
    const topic = new Topic<undefined>('configuration', 1)
    foreign.push(topic)
    await topic.publish(undefined)
  }

  afterEach(() => {
    foreign.splice(0).forEach((topic) => topic.destroy())
  })

  it('given a published configuration, when an empty one arrives, then config is null', async () => {
    const result = await renderPublished()

    await publishEmptyConfiguration()

    await vi.waitFor(() => expect(result.current.config).toBeNull())
  })

  it('given an empty configuration, when getProperty is called, then undefined is returned', async () => {
    const result = await renderPublished()
    await publishEmptyConfiguration()
    await vi.waitFor(() => expect(result.current.config).toBeNull())

    await expect(result.current.getProperty(CONFIG_KEY.APP_VERSION)).resolves.toBeUndefined()
  })
})

describe('ConfigurationProvider subscription', () => {
  it('given a mounted provider, when it unmounts, then it stops listening to the configuration topic', () => {
    const configurations = new Subject<Config>()
    vi.spyOn(ConfigurationTopic.prototype, 'asObservable').mockReturnValue(configurations)
    const { unmount } = renderHook(() => useConfiguration(), { wrapper })
    expect(configurations.observed).toBe(true)

    unmount()

    expect(configurations.observed).toBe(false)
  })
})

describe('useConfiguration properties', () => {
  it('given a published configuration, when getProperty is called, then the value of the key is returned', async () => {
    const result = await renderPublished()
    await result.current.setProperty(CONFIG_KEY.TKIT_PORTAL_ID, 'portal123')

    await expect(result.current.getProperty(CONFIG_KEY.TKIT_PORTAL_ID)).resolves.toBe('portal123')
  })

  it('given a key outside CONFIG_KEY, when getProperty is called, then undefined is returned', async () => {
    const result = await renderPublished()
    // Out of contract, source: a JavaScript application passing a key of a newer library version.
    const javaScriptCaller: { getProperty(key: string): Promise<string | undefined> } = result.current

    await expect(javaScriptCaller.getProperty('KEY_OF_A_NEWER_VERSION')).resolves.toBeUndefined()
  })

  it('given a published configuration, when setProperty is called, then the published configuration has the value', async () => {
    const result = await renderPublished()

    await result.current.setProperty(CONFIG_KEY.APP_BASE_HREF, '/new-base')

    await vi.waitFor(() => expect(result.current.config).toMatchObject({ APP_BASE_HREF: '/new-base' }))
  })
})

describe('useConfiguration setProperty', () => {
  it('given two concurrent setProperty calls, when both finish, then both keys are in the configuration', async () => {
    const result = await renderPublished()

    await Promise.all([
      result.current.setProperty(CONFIG_KEY.APP_BASE_HREF, '/base'),
      result.current.setProperty(CONFIG_KEY.APP_VERSION, '2.0.0'),
    ])

    await vi.waitFor(() =>
      expect(result.current.config).toMatchObject({ APP_BASE_HREF: '/base', APP_VERSION: '2.0.0' })
    )
  })
})
