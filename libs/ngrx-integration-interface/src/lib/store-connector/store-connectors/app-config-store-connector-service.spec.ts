import { EnvironmentInjector, createEnvironmentInjector } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { MockStore, provideMockStore } from '@ngrx/store/testing'
import { AppConfigServiceMock, provideAppConfigServiceMock } from '@onecx/angular-integration-interface/mocks'
import { OneCxActions } from '../onecx-actions'
import { AppConfigStoreConnectorService, provideAppConfigStoreConnector } from './app-config-store-connector-service'

describe('AppConfigStoreConnectorService', () => {
  const injectors: EnvironmentInjector[] = []

  function setup() {
    TestBed.configureTestingModule({ providers: [provideMockStore(), provideAppConfigServiceMock()] })
    const appConfigService = TestBed.inject(AppConfigServiceMock)
    const dispatch = vi.spyOn(TestBed.inject(MockStore), 'dispatch')
    return { appConfigService, dispatch }
  }

  function createApplication(): EnvironmentInjector {
    const injector = createEnvironmentInjector(provideAppConfigStoreConnector(), TestBed.inject(EnvironmentInjector))
    injectors.push(injector)
    return injector
  }

  afterEach(() => {
    injectors.splice(0).forEach((injector) => injector.destroy())
  })

  it('given an app configuration, when the connector is created, then appConfigChanged is dispatched for it', () => {
    const { appConfigService, dispatch } = setup()
    appConfigService.setProperty('key', 'test')

    createApplication().get(AppConfigStoreConnectorService)

    expect(dispatch).toHaveBeenLastCalledWith(OneCxActions.appConfigChanged({ appConfig: { key: 'test' } }))
  })

  it('given the connector is created, when the app configuration changes, then appConfigChanged is dispatched', () => {
    const { appConfigService, dispatch } = setup()
    createApplication()

    appConfigService.setProperty('key', 'changed')

    expect(dispatch).toHaveBeenLastCalledWith(OneCxActions.appConfigChanged({ appConfig: { key: 'changed' } }))
  })

  it('given the provider function, when the application starts, then the connector dispatches the configuration', () => {
    const { dispatch } = setup()

    createApplication()

    expect(dispatch).toHaveBeenCalledWith(OneCxActions.appConfigChanged({ appConfig: {} }))
  })

  it('given the connector is destroyed, when the app configuration changes, then nothing is dispatched for it', () => {
    const { appConfigService, dispatch } = setup()
    createApplication()
    injectors.splice(0).forEach((injector) => injector.destroy())
    dispatch.mockClear()

    appConfigService.setProperty('key', 'late')

    expect(dispatch).not.toHaveBeenCalled()
  })
})
