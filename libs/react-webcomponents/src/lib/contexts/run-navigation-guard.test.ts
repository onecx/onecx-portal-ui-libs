import { runNavigationGuard } from './run-navigation-guard'
import type { SyncedNavigationRequest } from './syncedNavigation'

const request = { action: 'push', from: undefined, to: { pathname: '/app/edit' } } as unknown as SyncedNavigationRequest

describe('runNavigationGuard', () => {
  it('given a guard result that is neither a boolean nor a redirect, denies the navigation', async () => {
    const guard = () => ({ redirectTo: 42 }) as never

    await expect(runNavigationGuard(guard, request)).resolves.toBe(false)
  })
})
