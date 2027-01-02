import { GuardsGatherer } from '../services/guards-gatherer'
import { GuardsNavigationStateController } from '../services/guards-navigation-controller'
import { ActivateGuardsWrapper } from './activate-guards-wrapper.utils'
import type { CanActivateGuard, GuardExecutionContext } from './guard-types.utils'

vi.mock('./logger.utils', () => ({
  createLogger: () => ({ error: vi.fn(), warn: vi.fn(), debug: vi.fn() }),
}))

const context: GuardExecutionContext = {
  location: { pathname: '/target', search: '', hash: '', state: null, key: 'target' },
  params: {},
  matches: [],
}

const allowing: CanActivateGuard = () => true
const denying: CanActivateGuard = () => false
const throwing: CanActivateGuard = () => {
  throw new Error('boom')
}
const rejecting: CanActivateGuard = () => Promise.reject(new Error('boom'))

function canActivate(guards: CanActivateGuard[]) {
  const state = new GuardsNavigationStateController().createNavigationRequestedState(Promise.resolve(true))
  return new ActivateGuardsWrapper().canActivate(context, guards, state)
}

describe('ActivateGuardsWrapper with failing guards', () => {
  it('given a guard that throws, when checked, then the activation is denied', async () => {
    await expect(canActivate([throwing])).resolves.toBe(false)
  })

  it('given a guard that rejects, when checked, then the activation is denied without a rejection', async () => {
    await expect(canActivate([rejecting])).resolves.toBe(false)
  })

  it('given a failing guard next to an allowing one, when checked, then the activation is denied', async () => {
    await expect(canActivate([allowing, throwing])).resolves.toBe(false)
  })

  it('given an allowing and a denying guard, when checked, then the activation is denied', async () => {
    await expect(canActivate([allowing, denying])).resolves.toBe(false)
  })

  it('given only allowing guards, when checked, then the activation is allowed', async () => {
    await expect(canActivate([allowing, () => Promise.resolve(true)])).resolves.toBe(true)
  })

  it('given no guards, when checked, then the activation is allowed', async () => {
    await expect(canActivate([])).resolves.toBe(true)
  })
})

describe('ActivateGuardsWrapper with a failing guard in the sync and check modes', () => {
  it('given a router sync, when a guard throws, then the activation stays allowed', async () => {
    const state = { isRouterSync: true }

    await expect(new ActivateGuardsWrapper().canActivate(context, [throwing], state)).resolves.toBe(true)
  })

  it('given a guard check, when a guard rejects, then the requesting application is vetoed', async () => {
    const gatherer = new GuardsGatherer(vi.fn())
    const resolveRoute = vi.spyOn(gatherer, 'resolveRoute').mockImplementation(() => undefined)
    const state = new GuardsNavigationStateController().createGuardCheckState()

    await expect(new ActivateGuardsWrapper(gatherer).canActivate(context, [rejecting], state)).resolves.toBe(false)
    expect(resolveRoute).toHaveBeenCalledWith('/target', false)
  })
})
