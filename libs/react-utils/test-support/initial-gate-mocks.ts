export { mockEvents, mockListeners } from './guard-transport-mocks'

jest.mock('@onecx/accelerator', () => ({
  ...jest.requireActual('@onecx/accelerator'),
  Gatherer: class {
    gather() {
      return Promise.resolve([])
    }
    destroy() {
      return undefined
    }
  },
}))
