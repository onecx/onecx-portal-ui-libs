/** Module factories shared by the synced router fixtures; use them through `jest.requireActual` in `jest.mock`. */
export function createReactIntegrationMock() {
  const React = jest.requireActual<typeof import('react')>('react')
  return {
    AppStateContext: React.createContext({}),
    useTopic: (_value: unknown, Topic: new () => unknown) => React.useState(() => new Topic())[0],
  }
}

export const sharedAccelerator = { deploymentPath: '/app/' }

export function createAcceleratorMock() {
  return { getLocation: () => ({ deploymentPath: sharedAccelerator.deploymentPath }) }
}

export const sharedLogger = { debug: jest.fn(), warn: jest.fn(), error: jest.fn() }

export function createLoggerMock() {
  return { createLogger: () => sharedLogger }
}
