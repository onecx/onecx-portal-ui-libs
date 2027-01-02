import { createActiveGatherer, createParticipant } from '../services/guards-gatherer.spec-setup'
import type { GuardDeactivationContext, GuardExecutionContext } from './guard-types.utils'

const location = (pathname: string) => ({ pathname, search: '', hash: '', state: null, key: pathname })

export const activationContext: GuardExecutionContext = { location: location('/target'), params: {}, matches: [] }

export const deactivationContext: GuardDeactivationContext = {
  location: location('/current'),
  nextLocation: location('/target'),
  params: {},
  matches: [],
}

/** A guard check which another application requested for `/target` and which is still unanswered. */
export async function createPendingCheck() {
  const { gatherer, navigate } = createActiveGatherer()
  const answers = createParticipant().participant.gather({ url: '/target' })
  await vi.waitFor(() => expect(navigate).toHaveBeenCalled())
  return { gatherer, answers }
}
