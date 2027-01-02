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
      endpoints: [{ name: 'order', path: '/orders' }],
    },
  ],
}

describe('WorkspaceService.doesUrlExistFor', () => {
  const topics: CurrentWorkspaceTopic[] = []
  let service: WorkspaceService

  function publish(value: Workspace) {
    const topic = new CurrentWorkspaceTopic()
    topics.push(topic)
    return topic.publish(value)
  }

  function collect(appId: string, endpointName?: string) {
    const results: boolean[] = []
    service.doesUrlExistFor('sales', appId, endpointName).subscribe((exists) => results.push(exists))
    return results
  }

  beforeEach(() => {
    service = TestBed.inject(WorkspaceService)
  })

  afterEach(() => {
    topics.splice(0).forEach((topic) => topic.destroy())
  })

  it.each([
    ['sales-ui', undefined, true],
    ['unknown-ui', undefined, false],
    ['sales-ui', 'order', true],
    ['sales-ui', 'unknown', false],
  ])('given the app "%s" and endpoint "%s", when checked, then %s is returned', async (appId, endpoint, expected) => {
    const results = collect(appId, endpoint)

    await publish(workspace)

    await vi.waitFor(() => expect(results).toStrictEqual([expected]))
  })

  it('given no workspace yet, when checked, then the answer arrives once the workspace is published', async () => {
    const results = collect('sales-ui')
    const before = [...results]

    await publish(workspace)

    await vi.waitFor(() => expect(results).toStrictEqual([true]))
    expect(before).toStrictEqual([])
  })

  it('given a subscriber, when a workspace without the app is published, then the answer follows', async () => {
    const results = collect('sales-ui')
    await publish(workspace)

    await publish({ ...workspace, routes: [] })

    await vi.waitFor(() => expect(results).toStrictEqual([true, false]))
  })
})
