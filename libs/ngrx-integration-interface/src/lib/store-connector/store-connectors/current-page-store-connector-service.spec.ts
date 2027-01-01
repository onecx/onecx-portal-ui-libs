import { EnvironmentInjector, createEnvironmentInjector } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { MockStore, provideMockStore } from '@ngrx/store/testing'
import { AppStateService } from '@onecx/angular-integration-interface'
import { CurrentPageTopic, PageInfo } from '@onecx/integration-interface'
import { OneCxActions } from '../onecx-actions'
import {
  CurrentPageStoreConnectorService,
  provideCurrentPageStoreConnector,
} from './current-page-store-connector-service'

// the topic only passes on a page whose path is the path of the document
function createPage(pageName: string): PageInfo {
  return { path: document.location.pathname, pageName }
}

describe('CurrentPageStoreConnectorService', () => {
  const injectors: EnvironmentInjector[] = []
  const topics: CurrentPageTopic[] = []

  function setup() {
    TestBed.configureTestingModule({ providers: [provideMockStore()] })
    const dispatch = vi.spyOn(TestBed.inject(MockStore), 'dispatch')
    const shellTopic = new CurrentPageTopic()
    topics.push(shellTopic)
    return { shellTopic, dispatch }
  }

  function createApplication(): EnvironmentInjector {
    const injector = createEnvironmentInjector(provideCurrentPageStoreConnector(), TestBed.inject(EnvironmentInjector))
    injectors.push(injector)
    return injector
  }

  function destroyApplications() {
    injectors.splice(0).forEach((injector) => injector.destroy())
  }

  afterEach(() => {
    destroyApplications()
    topics.splice(0).forEach((topic) => topic.destroy())
  })

  it('given the connector is created, when the current page is published, then currentPageChanged is dispatched for it', async () => {
    const { shellTopic, dispatch } = setup()
    createApplication().get(CurrentPageStoreConnectorService)

    await shellTopic.publish(createPage('first'))

    const expected = OneCxActions.currentPageChanged({ currentPage: createPage('first') })
    await vi.waitFor(() => expect(dispatch).toHaveBeenCalledWith(expected))
  })

  it('given the provider function, when the application starts, then a published current page is dispatched', async () => {
    const { shellTopic, dispatch } = setup()
    createApplication()

    await shellTopic.publish(createPage('second'))

    const expected = OneCxActions.currentPageChanged({ currentPage: createPage('second') })
    await vi.waitFor(() => expect(dispatch).toHaveBeenCalledWith(expected))
  })

  it('given the connector is destroyed, when a current page is published, then nothing is dispatched', async () => {
    const { shellTopic, dispatch } = setup()
    createApplication()
    destroyApplications()
    const received: unknown[] = []
    TestBed.inject(AppStateService).currentPage$.subscribe((value) => received.push(value))

    await shellTopic.publish(createPage('first'))

    await vi.waitFor(() => expect(received).toContainEqual(createPage('first')))
    expect(dispatch).not.toHaveBeenCalled()
  })
})
