import { act, render } from '@testing-library/react'
import { useContext } from 'react'
import { type NavigateFunction, useNavigate } from 'react-router'
import { SyncedLocationContext, SyncedRouterProvider } from './syncedLocationContext'

type Location = { url?: string; isFirst: boolean }

const { publish, listeners } = vi.hoisted(() => ({
  publish: vi.fn(),
  listeners: new Set<(location: { url?: string; isFirst: boolean }) => void>(),
}))

vi.mock('@onecx/integration-interface', () => ({
  CurrentLocationTopic: class {},
}))

vi.mock('@onecx/react-integration-interface', () => {
  const topic = {
    publish,
    subscribe: (listener: (location: { url?: string; isFirst: boolean }) => void) => {
      listeners.add(listener)
      return { unsubscribe: () => listeners.delete(listener) }
    },
  }
  return { useTopic: () => topic }
})

let navigate: NavigateFunction
let synced: Location | undefined

function Probe() {
  navigate = useNavigate()
  synced = useContext(SyncedLocationContext)
  return null
}

function startOn(url: string, baseHref?: string) {
  if (baseHref) document.head.innerHTML = `<base href="${baseHref}">`
  window.history.replaceState(null, '', url)
  return render(
    <SyncedRouterProvider>
      <Probe />
    </SyncedRouterProvider>
  )
}

function receive(location: Location) {
  act(() => listeners.forEach((listener) => listener(location)))
}

async function navigateTo(url: string) {
  await act(async () => {
    await navigate(url)
  })
}

function reset() {
  document.head.innerHTML = ''
  listeners.clear()
  publish.mockReset().mockResolvedValue(undefined)
}

describe('SyncedRouterProvider topic URLs', () => {
  beforeEach(reset)

  it.each([
    { baseHref: undefined, url: '/x' },
    { baseHref: '/app/', url: '/app/x' },
    { baseHref: '/app', url: '/app/x' },
    { baseHref: '/app/', url: '/' },
    { baseHref: '/app/', url: '' },
  ])('given the base href $baseHref, when the topic sends "$url", then it is provided', ({ baseHref, url }) => {
    startOn('/app/start', baseHref)

    receive({ url, isFirst: true })

    expect(synced).toEqual({ url, isFirst: true })
  })

  it.each(['/other/x', '/application'])(
    'given the base href /app, when the topic sends "%s", then it is ignored',
    (url) => {
      startOn('/app/start', '/app')

      receive({ url, isFirst: true })

      expect(synced).toEqual({ url: '/app/start', isFirst: false })
    }
  )
})

describe('SyncedRouterProvider topic messages', () => {
  beforeEach(reset)

  it('given a navigation, when the topic sends the current URL, then the provided location stays', async () => {
    startOn('/a')
    await navigateTo('/b')

    receive({ url: '/b', isFirst: true })

    expect(synced).toEqual({ url: '/a', isFirst: false })
  })

  it('given a message without URL, when it arrives, then the current URL is provided', () => {
    startOn('/a')

    receive({ isFirst: true })

    expect(synced).toEqual({ url: '/a', isFirst: true })
  })

  it('given an unmounted provider, when it was subscribed, then no listener remains', () => {
    const { unmount } = startOn('/a')

    unmount()

    expect(listeners.size).toBe(0)
  })
})

describe('SyncedRouterProvider pending topic URL', () => {
  beforeEach(reset)

  it('given a topic URL not yet reached, when the router moves elsewhere, then nothing is published', async () => {
    startOn('/a')
    receive({ url: '/c', isFirst: false })

    await navigateTo('/x')
    await navigateTo('/y')

    expect(publish).not.toHaveBeenCalled()
  })

  it('given a reached topic URL, when the router moves on, then the new URL is published', async () => {
    startOn('/a')
    receive({ url: '/c', isFirst: false })
    await navigateTo('/c')

    await navigateTo('/x')

    expect(publish).toHaveBeenCalledWith({ url: '/x', isFirst: false })
  })
})
