import { EnvironmentInjector, createEnvironmentInjector } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { MockStore, provideMockStore } from '@ngrx/store/testing'
import { AppStateServiceMock, provideAppStateServiceMock } from '@onecx/angular-integration-interface/mocks'
import { Workspace } from '@onecx/integration-interface'
import { OneCxActions } from '../onecx-actions'
import {
  CurrentWorkspaceStoreConnectorService,
  provideCurrentWorkspaceStoreConnector,
} from './current-workspace-store-connector-service'

function createWorkspace(workspaceName: string): Workspace {
  return { baseUrl: '/', workspaceName, portalName: workspaceName, microfrontendRegistrations: [] }
}

describe('CurrentWorkspaceStoreConnectorService', () => {
  const injectors: EnvironmentInjector[] = []

  function setup() {
    TestBed.configureTestingModule({ providers: [provideMockStore(), provideAppStateServiceMock()] })
    const appStateService = TestBed.inject(AppStateServiceMock)
    const dispatch = vi.spyOn(TestBed.inject(MockStore), 'dispatch')
    return { appStateService, dispatch }
  }

  function createApplication(): EnvironmentInjector {
    const parent = TestBed.inject(EnvironmentInjector)
    const injector = createEnvironmentInjector(provideCurrentWorkspaceStoreConnector(), parent)
    injectors.push(injector)
    return injector
  }

  function destroyApplications() {
    injectors.splice(0).forEach((injector) => injector.destroy())
  }

  afterEach(() => {
    destroyApplications()
  })

  it('given the connector is created, when a current workspace is published, then currentWorkspaceChanged is dispatched for it', async () => {
    const { appStateService, dispatch } = setup()
    createApplication().get(CurrentWorkspaceStoreConnectorService)

    await appStateService.currentWorkspace$.publish(createWorkspace('published'))

    const currentWorkspace = createWorkspace('published')
    expect(dispatch).toHaveBeenLastCalledWith(OneCxActions.currentWorkspaceChanged({ currentWorkspace }))
  })

  it('given the provider function, when the application starts, then the connector dispatches the current workspace', async () => {
    const { appStateService, dispatch } = setup()
    await appStateService.currentWorkspace$.publish(createWorkspace('initial'))

    createApplication()

    const currentWorkspace = createWorkspace('initial')
    expect(dispatch).toHaveBeenCalledWith(OneCxActions.currentWorkspaceChanged({ currentWorkspace }))
  })

  it('given the connector is destroyed, when a current workspace is published, then nothing is dispatched for it', async () => {
    const { appStateService, dispatch } = setup()
    createApplication()
    destroyApplications()
    dispatch.mockClear()
    const received: Workspace[] = []
    appStateService.currentWorkspace$.subscribe((workspace) => received.push(workspace))

    await appStateService.currentWorkspace$.publish(createWorkspace('late'))

    expect(received).toContainEqual(createWorkspace('late'))
    expect(dispatch).not.toHaveBeenCalled()
  })
})
