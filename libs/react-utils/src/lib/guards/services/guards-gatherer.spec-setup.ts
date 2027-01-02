import { Gatherer } from '@onecx/accelerator'
import { GuardsGatherer } from './guards-gatherer'
import type { GuardResultRequest, GuardResultResponse } from './guards-gatherer'

type Participant = Gatherer<GuardResultRequest, GuardResultResponse>

const gatherers: GuardsGatherer[] = []
const participants: Participant[] = []

export function createGatherer(navigate = vi.fn()) {
  const gatherer = new GuardsGatherer(navigate)
  gatherers.push(gatherer)
  return { gatherer, navigate }
}

export function createActiveGatherer(navigate = vi.fn()) {
  const created = createGatherer(navigate)
  created.gatherer.activate()
  return created
}

/** Another application taking part in the guard checks. */
export function createParticipant(answer = vi.fn((_request: GuardResultRequest) => Promise.resolve(true))) {
  const participant: Participant = new Gatherer('GuardGatherer', 1, answer)
  participants.push(participant)
  return { participant, answer }
}

export function destroyGatherers() {
  gatherers.splice(0).forEach((gatherer) => gatherer.deactivate())
  participants.splice(0).forEach((participant) => participant.destroy())
}
