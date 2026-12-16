/** Module factories shared by the synced router fixtures; use them through `jest.requireActual` in `jest.mock`. */
export function createReactIntegrationMock() {
  const React = jest.requireActual<typeof import('react')>('react')
  return {
    AppStateContext: React.createContext({}),
    useTopic: (_value: unknown, Topic: new () => unknown) => React.useState(() => new Topic())[0],
  }
}

export function createAcceleratorMock() {
  return { getLocation: () => ({ deploymentPath: '/app/' }) }
}

export function createLoggerMock() {
  return { createLogger: () => ({ debug: jest.fn(), warn: jest.fn(), error: jest.fn() }) }
}
