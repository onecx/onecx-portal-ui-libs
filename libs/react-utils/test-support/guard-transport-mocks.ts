import type { CurrentLocationTopicPayload } from '@onecx/integration-interface'

/**
 * Mocks the transports between the SyncedRouterProvider and the GuardsConnector (topics and React integration).
 * Import this module before the code under test; the accelerator Gatherer stays mocked per test file.
 */
export const mockListeners: ((location: CurrentLocationTopicPayload) => void)[] = []
export const mockEvents: unknown[] = []

jest.mock('react-router', () => {
  // React Router needs TextEncoder, which jsdom does not provide.
  const { TextDecoder, TextEncoder } = jest.requireActual<typeof import('node:util')>('node:util')
  Object.assign(globalThis, { TextDecoder, TextEncoder })
  return jest.requireActual('react-router')
})

jest.mock('@onecx/integration-interface', () =>
  jest.requireActual<typeof import('./guard-topic-mocks')>('./guard-topic-mocks').createGuardTopicMocks(
    () => mockListeners,
    () => mockEvents
  )
)

jest.mock('@onecx/react-integration-interface', () =>
  jest.requireActual<typeof import('./guard-topic-mocks')>('./guard-topic-mocks').createGuardReactIntegrationMock()
)
