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
