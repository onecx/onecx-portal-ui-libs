import { EnvironmentInjector, createEnvironmentInjector } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { MockStore, provideMockStore } from '@ngrx/store/testing'
import { UserServiceMock, provideUserServiceMock } from '@onecx/angular-integration-interface/mocks'
import { OneCxActions } from '../onecx-actions'
import {
  PermissionsStoreConnectorService,
  providePermissionsStoreConnector,
} from './permissions-store-connector-service'

describe('PermissionsStoreConnectorService', () => {
  const injectors: EnvironmentInjector[] = []

  function setup() {
    TestBed.configureTestingModule({ providers: [provideMockStore(), provideUserServiceMock()] })
    const userService = TestBed.inject(UserServiceMock)
    const dispatch = vi.spyOn(TestBed.inject(MockStore), 'dispatch')
    return { userService, dispatch }
  }

  function createApplication(): EnvironmentInjector {
    const injector = createEnvironmentInjector(providePermissionsStoreConnector(), TestBed.inject(EnvironmentInjector))
    injectors.push(injector)
    return injector
  }

  function destroyApplications() {
    injectors.splice(0).forEach((injector) => injector.destroy())
  }

  afterEach(() => {
    destroyApplications()
  })

  it('given the connector is created, when permissions are published, then permissionsChanged is dispatched for them', async () => {
    const { userService, dispatch } = setup()
    createApplication().get(PermissionsStoreConnectorService)

    await userService.permissionsTopic$.publish(['READ', 'WRITE'])

    const permissions = ['READ', 'WRITE']
    expect(dispatch).toHaveBeenLastCalledWith(OneCxActions.permissionsChanged({ permissions }))
  })

  it('given the provider function, when the application starts, then the connector dispatches the permissions', async () => {
    const { userService, dispatch } = setup()
    await userService.permissionsTopic$.publish(['INITIAL'])

    createApplication()

    expect(dispatch).toHaveBeenCalledWith(OneCxActions.permissionsChanged({ permissions: ['INITIAL'] }))
  })

  it('given the connector is destroyed, when permissions are published, then nothing is dispatched for them', async () => {
    const { userService, dispatch } = setup()
    createApplication()
    destroyApplications()
    dispatch.mockClear()
    const received: string[][] = []
    userService.getPermissions().subscribe((permissions) => received.push(permissions))

    await userService.permissionsTopic$.publish(['LATE'])

    expect(received).toContainEqual(['LATE'])
    expect(dispatch).not.toHaveBeenCalled()
  })
})
