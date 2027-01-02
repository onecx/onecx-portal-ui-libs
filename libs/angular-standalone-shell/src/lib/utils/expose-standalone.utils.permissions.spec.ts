import { APP_INITIALIZER, type FactoryProvider } from '@angular/core'
import { PermissionsTopic } from '@onecx/integration-interface'
import { provideStandaloneProviders } from './expose-standalone.utils'

const publisher = () => ({ publish: vi.fn() })

describe('standalone permissions', () => {
  const topics: PermissionsTopic[] = []
  const createTopic = () => {
    const topic = new PermissionsTopic()
    topics.push(topic)
    return topic
  }

  afterEach(() => {
    topics.splice(0).forEach((topic) => topic.destroy())
  })

  it('given configured permissions when a topic is created after the initializer then it receives them', async () => {
    let serviceTopic: PermissionsTopic | undefined
    const userService = {
      profile$: publisher(),
      get permissionsTopic$() {
        return (serviceTopic ??= createTopic())
      },
    }
    const appStateService = { globalLoading$: publisher(), currentMfe$: publisher(), currentWorkspace$: publisher() }
    const config = { permissions: ['a#read'] }
    const initializer = provideStandaloneProviders(config).find(
      (provider) => 'provide' in provider && provider.provide === APP_INITIALIZER
    ) as FactoryProvider
    const configService = { init: vi.fn() }
    const themeService = { currentTheme$: publisher() }

    await initializer.useFactory(appStateService, userService, configService, themeService, config)()
    const received: string[][] = []
    createTopic().subscribe((value) => received.push(value))

    await vi.waitFor(() => expect(received).toEqual([['a#read']]))
  })
})
