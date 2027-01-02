import { act, render } from '@testing-library/react'
import { type NavigateFunction, useNavigate } from 'react-router'
import { SyncedRouterProvider } from './syncedLocationContext'

const { publish, listeners } = vi.hoisted(() => ({
  publish: vi.fn(),
  listeners: [] as Array<(location: { url: string; isFirst: boolean }) => void>,
}))

vi.mock('@onecx/integration-interface', () => ({
  CurrentLocationTopic: class {},
}))

vi.mock('@onecx/react-integration-interface', () => {
  const topic = {
    publish,
    subscribe: (listener: (location: { url: string; isFirst: boolean }) => void) => {
      listeners.push(listener)
      return { unsubscribe: () => undefined }
    },
  }
  return { useTopic: () => topic }
})

let navigate: NavigateFunction

function Navigator() {
  navigate = useNavigate()
  return null
}

function startOn(url: string) {
  window.history.replaceState(null, '', url)
  render(
    <SyncedRouterProvider>
      <Navigator />
    </SyncedRouterProvider>
  )
}

async function navigateTo(url: string) {
  await act(async () => {
    await navigate(url)
  })
}

function followTopic(url: string) {
  act(() => listeners.forEach((listener) => listener({ url, isFirst: false })))
}

function resetTopic() {
  listeners.length = 0
  publish.mockReset().mockResolvedValue(undefined)
}

function publishedUrls() {
  return publish.mock.calls.map(([payload]) => payload.url)
}

describe('SyncedRouterProvider publishing', () => {
  beforeEach(resetTopic)

  it('given the start URL, when nothing is navigated, then nothing is published', () => {
    startOn('/a')

    expect(publish).not.toHaveBeenCalled()
  })

  it('given the start URL, when the user navigates away, then the new URL is published', async () => {
    startOn('/a')

    await navigateTo('/b')

    expect(publish).toHaveBeenCalledWith({ url: '/b', isFirst: false })
  })

  it('given a published URL, when the user navigates back to the start URL, then it is published', async () => {
    startOn('/a')
    await navigateTo('/b')

    await navigateTo('/a')

    expect(publishedUrls()).toEqual(['/b', '/a'])
  })
})

describe('SyncedRouterProvider following the topic', () => {
  beforeEach(resetTopic)

  it('given a URL from the topic, when the router follows it, then it is not published back', async () => {
    startOn('/a')
    act(() => listeners.forEach((listener) => listener({ url: '/c', isFirst: false })))

    await navigateTo('/c')

    expect(publish).not.toHaveBeenCalled()
  })

  it('given a followed topic URL, when the user navigates to the start URL, then it is published', async () => {
    startOn('/a')
    followTopic('/c')
    await navigateTo('/c')

    await navigateTo('/a')

    expect(publishedUrls()).toEqual(['/a'])
  })
})
