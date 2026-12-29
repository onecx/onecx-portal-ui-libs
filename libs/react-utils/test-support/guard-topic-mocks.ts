import type { CurrentLocationTopicPayload } from '@onecx/integration-interface'

type LocationListener = (location: CurrentLocationTopicPayload) => void

function createCurrentLocationTopicMock(getListeners: () => LocationListener[]) {
  return class {
    subscribe(listener: LocationListener) {
      getListeners().push(listener)
      return { unsubscribe: () => getListeners().splice(getListeners().indexOf(listener), 1) }
    }
    publish() {
      return Promise.resolve()
    }
    destroy() {
      return undefined
    }
  }
}

function createEventsTopicMock(getEvents: () => unknown[]) {
  return class {
    publish(event: unknown) {
      getEvents().push(event)
      return Promise.resolve()
    }
    destroy() {
      return undefined
    }
  }
}

export function createGuardTopicMocks(getListeners: () => LocationListener[], getEvents: () => unknown[] = () => []) {
  return {
    CurrentLocationTopic: createCurrentLocationTopicMock(getListeners),
    EventsTopic: createEventsTopicMock(getEvents),
  }
}

export function createGuardReactIntegrationMock() {
  const React = jest.requireActual<typeof import('react')>('react')
  return {
    AppStateContext: React.createContext({}),
    useTopic: (_value: unknown, Topic: new () => unknown) => React.useState(() => new Topic())[0],
    useAppState: () => ({}),
    useConfiguration: () => ({ config: undefined }),
  }
}
