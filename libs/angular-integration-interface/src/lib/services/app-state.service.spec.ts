import { TestBed } from '@angular/core/testing'
import {
  CurrentLocationTopic,
  CurrentLocationTopicPayload,
  CurrentMfeTopic,
  CurrentPageTopic,
  CurrentWorkspaceTopic,
  GlobalErrorTopic,
  GlobalLoadingTopic,
  IsAuthenticatedTopic,
  MfeInfo,
  PageInfo,
  Workspace,
} from '@onecx/integration-interface'
import { AppStateService } from './app-state.service'

interface Channel<T> {
  subscribe(next: (value: T) => void): unknown
  publish(value: T): Promise<void>
  destroy(): void
}

const topics: { destroy(): void }[] = []

function createTopic<T>(topic: Channel<T>): Channel<T> {
  topics.push(topic)
  return topic
}

interface ChannelOptions<T, C extends Channel<T>> {
  name: string
  read(service: AppStateService): C
  replace(service: AppStateService, topic: C): void
  create(): C
  value: T
}

function collect<T>(source: Channel<T>): T[] {
  const received: T[] = []
  source.subscribe((next) => received.push(next))
  return received
}

// Connects one topic of the service with a topic of another app on the same channel.
function channel<T, C extends Channel<T>>(options: ChannelOptions<T, C>) {
  const { name, read, replace, create, value } = options
  return {
    name,
    read,
    value,
    override(service: AppStateService) {
      const own = create()
      topics.push(own)
      replace(service, own)
      return own
    },
    listenToService: (service: AppStateService) => collect(read(service)),
    listenToChannel: () => collect(createTopic(create())),
    publish: () => createTopic(create()).publish(value),
  }
}

const mfe: MfeInfo = {
  mountPath: '/',
  remoteBaseUrl: '.',
  baseHref: '/',
  shellName: 'shell',
  appId: 'a',
  productName: 'p',
}
const workspace: Workspace = { baseUrl: '/', workspaceName: 'w', portalName: 'w', microfrontendRegistrations: [] }

const location: CurrentLocationTopicPayload = { url: '/x', isFirst: true }

const currentPage = (): PageInfo | undefined => ({ path: document.location.pathname })

const authenticated = (): void => undefined

const channels = [
  channel({
    name: 'globalError$',
    read: (service) => service.globalError$,
    replace: (service, topic: GlobalErrorTopic) => (service.globalError$ = topic),
    create: () => new GlobalErrorTopic(),
    value: 'failed',
  }),
  channel({
    name: 'globalLoading$',
    read: (service) => service.globalLoading$,
    replace: (service, topic: GlobalLoadingTopic) => (service.globalLoading$ = topic),
    create: () => new GlobalLoadingTopic(),
    value: true,
  }),
  channel({
    name: 'currentMfe$',
    read: (service) => service.currentMfe$,
    replace: (service, topic: CurrentMfeTopic) => (service.currentMfe$ = topic),
    create: () => new CurrentMfeTopic(),
    value: mfe,
  }),
  channel({
    name: 'currentLocation$',
    read: (service) => service.currentLocation$,
    replace: (service, topic: CurrentLocationTopic) => (service.currentLocation$ = topic),
    create: () => new CurrentLocationTopic(),
    value: location,
  }),
  channel({
    name: 'currentPage$',
    read: (service) => service.currentPage$,
    replace: (service, topic: CurrentPageTopic) => (service.currentPage$ = topic),
    create: () => new CurrentPageTopic(),
    value: currentPage(),
  }),
  channel({
    name: 'currentWorkspace$',
    read: (service) => service.currentWorkspace$,
    replace: (service, topic: CurrentWorkspaceTopic) => (service.currentWorkspace$ = topic),
    create: () => new CurrentWorkspaceTopic(),
    value: workspace,
  }),
  channel({
    name: 'isAuthenticated$',
    read: (service) => service.isAuthenticated$,
    replace: (service, topic: IsAuthenticatedTopic) => (service.isAuthenticated$ = topic),
    create: () => new IsAuthenticatedTopic(),
    value: authenticated(),
  }),
]

describe('AppStateService', () => {
  let service: AppStateService

  beforeEach(() => {
    service = TestBed.inject(AppStateService)
  })

  afterEach(() => {
    topics.splice(0).forEach((topic) => topic.destroy())
  })

  it.each(channels)('given a value published by another app, when $name is read, then it is received', async (row) => {
    const received = row.listenToService(service)

    await row.publish()

    await vi.waitFor(() => expect(received).toStrictEqual([row.value]))
  })

  it.each(channels)('given $name was read before, when it is read again, then it is the same topic', (row) => {
    expect(row.read(service)).toBe(row.read(service))
  })

  it.each(channels)('given a topic was set as $name, when it is read, then the set topic is returned', (row) => {
    const own = row.override(service)

    expect(row.read(service)).toBe(own)
  })

  it.each(channels)(
    'given $name and a destroyed service, when a value is published, then it is not received',
    async (row) => {
      const received = row.listenToService(service)
      const control = row.listenToChannel()

      service.ngOnDestroy()
      await row.publish()

      await vi.waitFor(() => expect(control).toStrictEqual([row.value]))
      expect(received).toEqual([])
    }
  )

  it('given no topic was used, when the service is destroyed, then nothing fails', () => {
    expect(() => service.ngOnDestroy()).not.toThrow()
  })
})
