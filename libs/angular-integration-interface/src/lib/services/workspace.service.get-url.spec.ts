import { TestBed } from '@angular/core/testing'
import { CurrentWorkspaceTopic, Workspace } from '@onecx/integration-interface'
import { WorkspaceService } from './workspace.service'

const workspace: Workspace = {
  baseUrl: 'http://host',
  workspaceName: 'test',
  portalName: 'test',
  microfrontendRegistrations: [],
  routes: [
    {
      appId: 'sales-ui',
      productName: 'sales',
      baseUrl: 'http://host/sales',
      endpoints: [{ name: 'order', path: '/orders/{id}' }],
    },
  ],
}

describe('WorkspaceService.getUrl', () => {
  const topics: CurrentWorkspaceTopic[] = []
  let service: WorkspaceService

  function publish(value: Workspace) {
    const topic = new CurrentWorkspaceTopic()
    topics.push(topic)
    return topic.publish(value)
  }

  function collect(urls$ = service.getUrl('sales', 'sales-ui')) {
    const urls: string[] = []
    urls$.subscribe((url) => urls.push(url))
    return urls
  }

  beforeEach(() => {
    service = TestBed.inject(WorkspaceService)
  })

  afterEach(() => {
    topics.splice(0).forEach((topic) => topic.destroy())
  })

  it('given a workspace with a route for the app, when asked, then the route URL is returned', async () => {
    const urls = collect()

    await publish(workspace)

    await vi.waitFor(() => expect(urls).toStrictEqual(['http://host/sales']))
  })

  it('given an endpoint with a parameter, when asked with its value, then the filled URL is returned', async () => {
    const urls = collect(service.getUrl('sales', 'sales-ui', 'order', { id: 42 }))

    await publish(workspace)

    await vi.waitFor(() => expect(urls).toStrictEqual(['http://host/sales/orders/42']))
  })

  it('given no route and no workspace base URL, when asked for an unknown app, then it is empty', async () => {
    const urls = collect(service.getUrl('sales', 'unknown-ui'))

    await publish({ ...workspace, baseUrl: '' })

    await vi.waitFor(() => expect(urls).toStrictEqual(['']))
  })

  it('given no workspace yet, when asked, then the URL arrives once the workspace is published', async () => {
    const urls = collect()
    const before = [...urls]

    await publish(workspace)

    await vi.waitFor(() => expect(urls).toStrictEqual(['http://host/sales']))
    expect(before).toStrictEqual([])
  })

  it('given a subscriber, when another workspace is published, then its URL follows', async () => {
    const urls = collect()
    await publish(workspace)

    await publish({ ...workspace, routes: [] })

    await vi.waitFor(() => expect(urls).toStrictEqual(['http://host/sales', 'http://host']))
  })
})
