import { GuardsGatherer } from '../services/guards-gatherer'
import { GuardsNavigationStateController } from '../services/guards-navigation-controller'
import { DeactivateGuardsWrapper } from './deactivate-guards-wrapper.utils'
import type { CanDeactivateGuard, GuardDeactivationContext } from './guard-types.utils'

vi.mock('./logger.utils', () => ({
  createLogger: () => ({ error: vi.fn(), warn: vi.fn(), debug: vi.fn() }),
}))

const context: GuardDeactivationContext = {
  location: { pathname: '/target', search: '', hash: '', state: null, key: 'target' },
  params: {},
  matches: [],
  nextLocation: { pathname: '/next', search: '', hash: '', state: null, key: 'next' },
}

const allowing: CanDeactivateGuard = () => true
const denying: CanDeactivateGuard = () => false
const throwing: CanDeactivateGuard = () => {
  throw new Error('boom')
}
const rejecting: CanDeactivateGuard = () => Promise.reject(new Error('boom'))

function canDeactivate(guards: CanDeactivateGuard[]) {
  const state = new GuardsNavigationStateController().createNavigationRequestedState(Promise.resolve(true))
  return new DeactivateGuardsWrapper().canDeactivate(context, guards, state)
}

describe('DeactivateGuardsWrapper with failing guards', () => {
  it('given a guard that throws, when checked, then the deactivation is denied', async () => {
    await expect(canDeactivate([throwing])).resolves.toBe(false)
  })

  it('given a guard that rejects, when checked, then the deactivation is denied without a rejection', async () => {
    await expect(canDeactivate([rejecting])).resolves.toBe(false)
  })

  it('given a failing guard next to an allowing one, when checked, then the deactivation is denied', async () => {
    await expect(canDeactivate([allowing, throwing])).resolves.toBe(false)
  })

  it('given an allowing and a denying guard, when checked, then the deactivation is denied', async () => {
    await expect(canDeactivate([allowing, denying])).resolves.toBe(false)
  })

  it('given only allowing guards, when checked, then the deactivation is allowed', async () => {
    await expect(canDeactivate([allowing, () => Promise.resolve(true)])).resolves.toBe(true)
  })

  it('given no guards, when checked, then the deactivation is allowed', async () => {
    await expect(canDeactivate([])).resolves.toBe(true)
  })
})

describe('DeactivateGuardsWrapper with a failing guard in the sync and check modes', () => {
  it('given a router sync, when a guard throws, then the deactivation stays allowed', async () => {
    const state = { isRouterSync: true }

    await expect(new DeactivateGuardsWrapper().canDeactivate(context, [throwing], state)).resolves.toBe(true)
  })

  it('given a guard check, when a guard rejects, then the requesting application is vetoed', async () => {
    const gatherer = new GuardsGatherer(vi.fn())
    const resolveRoute = vi.spyOn(gatherer, 'resolveRoute').mockImplementation(() => undefined)
    const state = new GuardsNavigationStateController().createGuardCheckState()

    await expect(new DeactivateGuardsWrapper(gatherer).canDeactivate(context, [rejecting], state)).resolves.toBe(false)
    expect(resolveRoute).toHaveBeenCalledWith('/next', false)
  })
})
