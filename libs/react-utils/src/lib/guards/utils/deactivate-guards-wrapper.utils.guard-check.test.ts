import { GuardsNavigationStateController } from '../services/guards-navigation-controller'
import { DeactivateGuardsWrapper } from './deactivate-guards-wrapper.utils'
import { destroyGatherers } from '../services/guards-gatherer.spec-setup'
import { deactivationContext, createPendingCheck } from './guard-wrappers.spec-setup'
import type { CanDeactivateGuard } from './guard-types.utils'

const controller = new GuardsNavigationStateController()
const allowing: CanDeactivateGuard = () => true
const denying: CanDeactivateGuard = () => false
const throwing: CanDeactivateGuard = () => {
  throw new Error('boom')
}
const rejecting: CanDeactivateGuard = () => Promise.reject(new Error('boom'))

const guardCheck = () => controller.createGuardCheckState()

describe('DeactivateGuardsWrapper in a guard check', () => {
  afterEach(destroyGatherers)

  it.each([
    { name: 'returns false', guard: denying },
    { name: 'rejects', guard: rejecting },
  ])('given a pending check, when the guard $name, then the requester is vetoed', async ({ guard }) => {
    const { gatherer, answers } = await createPendingCheck()

    await expect(
      new DeactivateGuardsWrapper(gatherer).canDeactivate(deactivationContext, [guard], guardCheck())
    ).resolves.toBe(false)

    await expect(answers).resolves.toEqual([false])
  })

  it('given a pending check, when the guards allow, then the wrapper leaves the check pending', async () => {
    const { gatherer, answers } = await createPendingCheck()

    await expect(
      new DeactivateGuardsWrapper(gatherer).canDeactivate(deactivationContext, [allowing], guardCheck())
    ).resolves.toBe(true)
    gatherer.resolveRoute('/target', true)

    await expect(answers).resolves.toEqual([true])
  })

  it('given no gatherer, when a guard denies, then the deactivation is denied', async () => {
    await expect(
      new DeactivateGuardsWrapper().canDeactivate(deactivationContext, [denying], guardCheck())
    ).resolves.toBe(false)
  })
})

describe('DeactivateGuardsWrapper with failing guards', () => {
  const passed = () => controller.createNavigationRequestedState(Promise.resolve(true))

  it('given a guard which throws, when asked, then the deactivation is denied', async () => {
    await expect(
      new DeactivateGuardsWrapper().canDeactivate(deactivationContext, [allowing, throwing], passed())
    ).resolves.toBe(false)
  })

  it('given a guard which rejects, when asked, then the deactivation is denied without a rejection', async () => {
    await expect(new DeactivateGuardsWrapper().canDeactivate(deactivationContext, [rejecting], passed())).resolves.toBe(
      false
    )
  })

  it('given a later router sync, when a guard throws, then the deactivation stays allowed', async () => {
    const state = { isRouterSync: true }

    await expect(new DeactivateGuardsWrapper().canDeactivate(deactivationContext, [throwing], state)).resolves.toBe(
      true
    )
  })
})
