import { GuardsNavigationStateController } from '../services/guards-navigation-controller'
import { ActivateGuardsWrapper } from './activate-guards-wrapper.utils'
import { destroyGatherers } from '../services/guards-gatherer.spec-setup'
import { activationContext, createPendingCheck } from './guard-wrappers.spec-setup'
import type { CanActivateGuard } from './guard-types.utils'

const controller = new GuardsNavigationStateController()
const allowing: CanActivateGuard = () => true
const denying: CanActivateGuard = () => false
const throwing: CanActivateGuard = () => {
  throw new Error('boom')
}
const rejecting: CanActivateGuard = () => Promise.reject(new Error('boom'))

const guardCheck = () => controller.createGuardCheckState()

describe('ActivateGuardsWrapper in a guard check', () => {
  afterEach(destroyGatherers)

  it.each([
    { name: 'returns false', guard: denying },
    { name: 'rejects', guard: rejecting },
  ])('given a pending check, when the guard $name, then the requester is vetoed', async ({ guard }) => {
    const { gatherer, answers } = await createPendingCheck()

    await expect(
      new ActivateGuardsWrapper(gatherer).canActivate(activationContext, [guard], guardCheck())
    ).resolves.toBe(false)

    await expect(answers).resolves.toEqual([false])
  })

  it('given a pending check, when the guards allow, then the wrapper leaves the check pending', async () => {
    const { gatherer, answers } = await createPendingCheck()

    await expect(
      new ActivateGuardsWrapper(gatherer).canActivate(activationContext, [allowing], guardCheck())
    ).resolves.toBe(true)
    gatherer.resolveRoute('/target', true)

    await expect(answers).resolves.toEqual([true])
  })

  it('given no gatherer, when a guard denies, then the activation is denied', async () => {
    await expect(new ActivateGuardsWrapper().canActivate(activationContext, [denying], guardCheck())).resolves.toBe(
      false
    )
  })
})

describe('ActivateGuardsWrapper with failing guards', () => {
  const passed = () => controller.createNavigationRequestedState(Promise.resolve(true))

  it('given a guard which throws, when asked, then the activation is denied', async () => {
    await expect(
      new ActivateGuardsWrapper().canActivate(activationContext, [allowing, throwing], passed())
    ).resolves.toBe(false)
  })

  it('given a guard which rejects, when asked, then the activation is denied without a rejection', async () => {
    await expect(new ActivateGuardsWrapper().canActivate(activationContext, [rejecting], passed())).resolves.toBe(false)
  })

  it('given a later router sync, when a guard throws, then the activation stays allowed', async () => {
    const state = { isRouterSync: true }

    await expect(new ActivateGuardsWrapper().canActivate(activationContext, [throwing], state)).resolves.toBe(true)
  })
})
