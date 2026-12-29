import { TextDecoder, TextEncoder } from 'node:util'

jest.mock('ts-semaphore', () => ({
  __esModule: true,
  default: class {
    use<T>(task: () => Promise<T>) {
      return task()
    }
  },
}))
Object.assign(globalThis, { TextDecoder, TextEncoder })

describe('guards barrel', () => {
  it('re-exports the guard hooks', async () => {
    const { useGuardCheck, useWrappedGuards } = await import('./index')
    expect(typeof useGuardCheck).toBe('function')
    expect(typeof useWrappedGuards).toBe('function')
  })
})
