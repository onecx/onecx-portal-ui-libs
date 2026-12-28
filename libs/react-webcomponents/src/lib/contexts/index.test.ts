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

describe('contexts barrel', () => {
  it('re-exports the synced router provider, navigation context and guard redirect resolver', async () => {
    const { resolveGuardRedirect, SyncedNavigationContext, SyncedRouterProvider } = await import('./index')
    expect(SyncedRouterProvider).toBeDefined()
    expect(SyncedNavigationContext).toBeDefined()
    expect(resolveGuardRedirect({ redirectTo: '/app/login' }, '/app')).toBe('/app/login')
  })
})
