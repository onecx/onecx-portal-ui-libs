import { EnvironmentInjector, createEnvironmentInjector } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { MockStore, provideMockStore } from '@ngrx/store/testing'
import { FakeTopic } from '@onecx/accelerator'
import { Theme } from '@onecx/integration-interface'
import { OneCxActions } from '../onecx-actions'
import {
  CurrentThemeStoreConnectorService,
  provideCurrentThemeStoreConnector,
} from './current-theme-store-connector-service'

// the connector creates its own topic, so the spec keeps hold of each instance it creates
const themeTopics = vi.hoisted((): FakeTopic<Theme>[] => [])

vi.mock('@onecx/integration-interface', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@onecx/integration-interface')>()
  return {
    ...actual,
    CurrentThemeTopic: vi.fn(function () {
      const topic = new FakeTopic<Theme>()
      themeTopics.push(topic)
      return topic
    }),
  }
})

describe('CurrentThemeStoreConnectorService', () => {
  const injectors: EnvironmentInjector[] = []

  function setup() {
    TestBed.configureTestingModule({ providers: [provideMockStore()] })
    return vi.spyOn(TestBed.inject(MockStore), 'dispatch')
  }

  function createApplication(): EnvironmentInjector {
    const parent = TestBed.inject(EnvironmentInjector)
    const injector = createEnvironmentInjector(provideCurrentThemeStoreConnector(), parent)
    injectors.push(injector)
    return injector
  }

  function destroyApplications() {
    injectors.splice(0).forEach((injector) => injector.destroy())
  }

  afterEach(() => {
    destroyApplications()
    themeTopics.splice(0)
  })

  it('given the connector is created, when a theme is published, then currentThemeChanged is dispatched for it', async () => {
    const dispatch = setup()
    createApplication().get(CurrentThemeStoreConnectorService)

    await themeTopics[0].publish({ id: 'theme', name: 'Theme' })

    const currentTheme = { id: 'theme', name: 'Theme' }
    expect(dispatch).toHaveBeenCalledWith(OneCxActions.currentThemeChanged({ currentTheme }))
  })

  it('given the provider function, when the application starts, then a published theme is dispatched', async () => {
    const dispatch = setup()
    createApplication()

    await themeTopics[0].publish({ name: 'Started' })

    const currentTheme = { name: 'Started' }
    expect(dispatch).toHaveBeenCalledWith(OneCxActions.currentThemeChanged({ currentTheme }))
  })

  it('given the connector is created, when the application is destroyed, then the theme topic is destroyed', () => {
    setup()
    createApplication()
    const destroy = vi.spyOn(themeTopics[0], 'destroy')

    destroyApplications()

    expect(destroy).toHaveBeenCalled()
  })
})
