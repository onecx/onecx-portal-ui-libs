import { EnvironmentInjector, createEnvironmentInjector } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { MockStore, provideMockStore } from '@ngrx/store/testing'
import { AppStateService } from '@onecx/angular-integration-interface'
import { CurrentMfeTopic, MfeInfo } from '@onecx/integration-interface'
import { OneCxActions } from '../onecx-actions'
import { CurrentMfeStoreConnectorService, provideCurrentMfeStoreConnector } from './current-mfe-store-connector-service'

function createMfe(appId: string): MfeInfo {
  return {
    mountPath: `/${appId}`,
    remoteBaseUrl: 'http://localhost:4201',
    baseHref: `/${appId}/`,
    shellName: 'shell',
    appId,
    productName: appId,
  }
}

describe('CurrentMfeStoreConnectorService', () => {
  const injectors: EnvironmentInjector[] = []
  const topics: CurrentMfeTopic[] = []

  function setup() {
    TestBed.configureTestingModule({ providers: [provideMockStore()] })
    const dispatch = vi.spyOn(TestBed.inject(MockStore), 'dispatch')
    const shellTopic = new CurrentMfeTopic()
    topics.push(shellTopic)
    return { shellTopic, dispatch }
  }

  function createApplication(): EnvironmentInjector {
    const injector = createEnvironmentInjector(provideCurrentMfeStoreConnector(), TestBed.inject(EnvironmentInjector))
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

  it('given the connector is created, when the current MFE is published, then currentMfeChanged is dispatched for it', async () => {
    const { shellTopic, dispatch } = setup()
    createApplication().get(CurrentMfeStoreConnectorService)

    await shellTopic.publish(createMfe('first'))

    const expected = OneCxActions.currentMfeChanged({ currentMfe: createMfe('first') })
    await vi.waitFor(() => expect(dispatch).toHaveBeenCalledWith(expected))
  })

  it('given the provider function, when the application starts, then a published current MFE is dispatched', async () => {
    const { shellTopic, dispatch } = setup()
    createApplication()

    await shellTopic.publish(createMfe('second'))

    const expected = OneCxActions.currentMfeChanged({ currentMfe: createMfe('second') })
    await vi.waitFor(() => expect(dispatch).toHaveBeenCalledWith(expected))
  })

  it('given the connector is destroyed, when a current MFE is published, then nothing is dispatched', async () => {
    const { shellTopic, dispatch } = setup()
    createApplication()
    destroyApplications()
    const received: unknown[] = []
    TestBed.inject(AppStateService).currentMfe$.subscribe((value) => received.push(value))

    await shellTopic.publish(createMfe('first'))

    await vi.waitFor(() => expect(received).toContainEqual(createMfe('first')))
    expect(dispatch).not.toHaveBeenCalled()
  })
})
