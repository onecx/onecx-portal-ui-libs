import { GuardsNavigationStateController } from '../services/guards-navigation-controller'
import { DeactivateGuardsWrapper } from './deactivate-guards-wrapper.utils'
import { deactivationContext } from './guard-wrappers.spec-setup'
import type { CanDeactivateGuard } from './guard-types.utils'

const controller = new GuardsNavigationStateController()
const allowing: CanDeactivateGuard = () => true
const denying: CanDeactivateGuard = () => false
const routerSync = { isRouterSync: true }

function check(guards: CanDeactivateGuard[], state = {}) {
  return new DeactivateGuardsWrapper().canDeactivate(deactivationContext, guards, state)
}

describe('DeactivateGuardsWrapper in the router sync', () => {
  it('given the initial sync, when a guard denies, then the deactivation is denied', async () => {
    await expect(check([denying], controller.createInitialRouterSyncState())).resolves.toBe(false)
  })

  it('given the initial sync, when every guard allows, then the deactivation is allowed', async () => {
    await expect(check([allowing], controller.createInitialRouterSyncState())).resolves.toBe(true)
  })

  it('given a later sync, when a guard denies, then the deactivation is still allowed', async () => {
    const guard = vi.fn(denying)

    await expect(check([guard], routerSync)).resolves.toBe(true)
    expect(guard).toHaveBeenCalledWith(deactivationContext)
  })
})

describe('DeactivateGuardsWrapper in a requested navigation', () => {
  it('given denying guard checks, when asked, then the deactivation is denied without running the guards', async () => {
    const guard = vi.fn(allowing)
    const state = controller.createNavigationRequestedState(Promise.resolve(false))

    await expect(check([guard], state)).resolves.toBe(false)
    expect(guard).not.toHaveBeenCalled()
  })

  it('given passing guard checks, when a guard denies, then the deactivation is denied', async () => {
    const state = controller.createNavigationRequestedState(Promise.resolve(true))

    await expect(check([allowing, denying], state)).resolves.toBe(false)
  })

  it('given passing guard checks, when every guard allows, then the deactivation is allowed', async () => {
    const state = controller.createNavigationRequestedState(Promise.resolve(true))

    await expect(check([allowing, () => Promise.resolve(true)], state)).resolves.toBe(true)
  })

  it('given no guard checks, when a guard denies, then the deactivation is denied', async () => {
    await expect(check([denying])).resolves.toBe(false)
  })

  it('given no guard checks, when every guard allows, then the deactivation is allowed', async () => {
    await expect(check([allowing])).resolves.toBe(true)
  })

  it('given no guards, when the guard checks deny, then the deactivation is allowed', async () => {
    const state = controller.createNavigationRequestedState(Promise.resolve(false))

    await expect(check([], state)).resolves.toBe(true)
  })
})
