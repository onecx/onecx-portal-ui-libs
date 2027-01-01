import { EnvironmentInjector, createEnvironmentInjector } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { MockStore, provideMockStore } from '@ngrx/store/testing'
import { FakeTopic } from '@onecx/accelerator'
import { ConfigurationService } from '@onecx/angular-integration-interface'
import { Config } from '@onecx/integration-interface'
import { OneCxActions } from '../onecx-actions'
import {
  ConfigurationStoreConnectorService,
  provideConfigurationStoreConnector,
} from './configuration-store-connector-service'

describe('ConfigurationStoreConnectorService', () => {
  const injectors: EnvironmentInjector[] = []
  let configTopic: FakeTopic<Config>

  function setup() {
    TestBed.configureTestingModule({
      providers: [provideMockStore(), { provide: ConfigurationService, useValue: { config$: configTopic } }],
    })
    return vi.spyOn(TestBed.inject(MockStore), 'dispatch')
  }

  function createApplication(): EnvironmentInjector {
    const parent = TestBed.inject(EnvironmentInjector)
    const injector = createEnvironmentInjector(provideConfigurationStoreConnector(), parent)
    injectors.push(injector)
    return injector
  }

  function destroyApplications() {
    injectors.splice(0).forEach((injector) => injector.destroy())
  }

  beforeEach(() => {
    configTopic = new FakeTopic<Config>()
  })

  afterEach(() => {
    destroyApplications()
    configTopic.destroy()
  })

  it('given the connector is created, when the initial configuration is published, then configChanged is dispatched for it', async () => {
    const dispatch = setup()
    createApplication().get(ConfigurationStoreConnectorService)

    await configTopic.publish({ a: '1' })

    expect(dispatch).toHaveBeenCalledTimes(1)
    expect(dispatch).toHaveBeenCalledWith(OneCxActions.configChanged({ config: { a: '1' } }))
  })

  it('given the initial configuration is published, when a changed configuration is published, then configChanged is dispatched for both, in that order', async () => {
    const dispatch = setup()
    createApplication()
    await configTopic.publish({ a: '1' })

    await configTopic.publish({ a: '1', b: '2' })

    expect(dispatch.mock.calls).toEqual([
      [OneCxActions.configChanged({ config: { a: '1' } })],
      [OneCxActions.configChanged({ config: { a: '1', b: '2' } })],
    ])
  })

  it('given the connector is destroyed, when a configuration is published, then no action is dispatched', async () => {
    const dispatch = setup()
    createApplication()
    destroyApplications()

    await configTopic.publish({ a: '1' })

    expect(dispatch).not.toHaveBeenCalled()
  })
})
