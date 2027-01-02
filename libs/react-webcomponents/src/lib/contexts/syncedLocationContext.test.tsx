import { act, render } from '@testing-library/react'
import { useContext } from 'react'
import { type NavigateFunction, useNavigate } from 'react-router'
import { CurrentLocationTopic, type CurrentLocationTopicPayload } from '@onecx/integration-interface'
import { SyncedLocationContext, SyncedRouterProvider } from './syncedLocationContext'

const topics: CurrentLocationTopic[] = []
let navigate: NavigateFunction
let synced: CurrentLocationTopicPayload | undefined

function Probe() {
  navigate = useNavigate()
  synced = useContext(SyncedLocationContext)
  return null
}

function createShellTopic() {
  const topic = new CurrentLocationTopic()
  topics.push(topic)
  const received: CurrentLocationTopicPayload[] = []
  topic.subscribe((location) => received.push(location))
  return { topic, received }
}

function startOn(url: string) {
  window.history.replaceState(null, '', url)
  render(
    <SyncedRouterProvider>
      <Probe />
    </SyncedRouterProvider>
  )
}

async function navigateTo(url: string) {
  await act(async () => {
    await navigate(url)
  })
}

function destroyTopics() {
  topics.splice(0).forEach((topic) => topic.destroy())
  vi.restoreAllMocks()
}

describe('SyncedRouterProvider with the current location topic', () => {
  afterEach(destroyTopics)

  it('given no topic message, when the provider renders, then it holds the URL of the router', () => {
    startOn('/start')

    expect(synced).toEqual({ url: '/start', isFirst: false })
  })

  it('given a message of the shell, when it arrives, then the provider holds its URL', async () => {
    startOn('/start')

    await act(() => createShellTopic().topic.publish({ url: '/from-shell', isFirst: true }))

    await vi.waitFor(() => expect(synced).toEqual({ url: '/from-shell', isFirst: true }))
  })
})

describe('SyncedRouterProvider publishing to the current location topic', () => {
  afterEach(destroyTopics)

  it('given the app navigates, when the router location changes, then the shell receives the URL', async () => {
    const { received } = createShellTopic()
    startOn('/one')

    await navigateTo('/two')

    await vi.waitFor(() => expect(received.at(-1)).toEqual({ url: '/two', isFirst: false }))
  })

  it('given a publication which fails, when the app navigates on, then the later URL is still published', async () => {
    const { received } = createShellTopic()
    startOn('/first')
    vi.spyOn(CurrentLocationTopic.prototype, 'publish').mockRejectedValueOnce(new Error('offline'))
    await navigateTo('/lost')

    await navigateTo('/second')

    await vi.waitFor(() => expect(received.at(-1)).toEqual({ url: '/second', isFirst: false }))
  })
})
