import { EventsTopic, EventType, type TopicEventType } from '@onecx/integration-interface'
import { config } from 'rxjs'
import { removeShellGlobals, setupWrapper } from './auth-service-wrapper.spec-setup'

const originalErrorHandler = config.onUnhandledError
const topics: EventsTopic[] = []

function createTopic(): EventsTopic {
  const topic = new EventsTopic()
  topics.push(topic)
  return topic
}

async function publishAndAwaitDelivery(event: TopicEventType): Promise<void> {
  const received: unknown[] = []
  createTopic().subscribe((delivered) => received.push(delivered.type))
  await createTopic().publish(event)
  await vi.waitFor(() => expect(received).toContain(event.type))
}

describe('AuthServiceWrapper logout button', () => {
  beforeEach(removeShellGlobals)

  afterEach(() => {
    topics.splice(0).forEach((topic) => topic.destroy())
    config.onUnhandledError = originalErrorHandler
    vi.restoreAllMocks()
    removeShellGlobals()
  })

  it('given an initialized wrapper, when the logout button is clicked, then the auth service logs out', async () => {
    const { wrapper, keycloak } = await setupWrapper()
    const logout = vi.spyOn(keycloak, 'logout')
    await wrapper.init()

    await publishAndAwaitDelivery({ type: EventType.AUTH_LOGOUT_BUTTON_CLICKED })

    await vi.waitFor(() => expect(logout).toHaveBeenCalledTimes(1))
  })

  it('given an initialized wrapper, when another event precedes the logout click, then the service logs out only once', async () => {
    const { wrapper, keycloak } = await setupWrapper()
    const logout = vi.spyOn(keycloak, 'logout')
    await wrapper.init()

    await publishAndAwaitDelivery({ type: EventType.NAVIGATED })
    await publishAndAwaitDelivery({ type: EventType.AUTH_LOGOUT_BUTTON_CLICKED })

    await vi.waitFor(() => expect(logout).toHaveBeenCalled())
    expect(logout).toHaveBeenCalledTimes(1)
  })

  it('given no auth service yet, when the logout button is clicked, then no error is raised', async () => {
    const onError = vi.fn()
    config.onUnhandledError = onError
    await setupWrapper()

    await publishAndAwaitDelivery({ type: EventType.AUTH_LOGOUT_BUTTON_CLICKED })
    await new Promise((resolve) => setTimeout(resolve))

    expect(onError).not.toHaveBeenCalled()
  })
})
