import { Gatherer } from '@onecx/accelerator'
import { AiAgentGatherer } from './ai-agent.gatherer'
import type { AiAgentRequest, AiAgentResponse } from './ai-agent.model'

const agent: AiAgentResponse = { id: 'agent-1', name: 'Agent' }
const gatherers: { destroy(): void }[] = []

function createGatherer<T extends { destroy(): void }>(gatherer: T): T {
  gatherers.push(gatherer)
  return gatherer
}

describe('AiAgentGatherer', () => {
  afterEach(() => {
    gatherers.splice(0).forEach((gatherer) => gatherer.destroy())
  })

  it('given two ai agent gatherers, when one gathers, then the answer of the other is returned', async () => {
    const answer = vi.fn((_request: AiAgentRequest) => Promise.resolve([agent]))
    createGatherer(new AiAgentGatherer(answer))
    const asker = createGatherer(new AiAgentGatherer(() => Promise.resolve(null)))

    const responses = await asker.gather({ appId: 'app-1' })

    expect(responses).toStrictEqual([[agent]])
    expect(answer).toHaveBeenCalledWith({ appId: 'app-1' })
  })

  it('given a provider on the aiAgent channel of version 1, when agents are gathered, then it answers', async () => {
    createGatherer(new Gatherer('aiAgent', 1, () => Promise.resolve([agent])))
    const asker = createGatherer(new AiAgentGatherer(() => Promise.resolve(null)))

    await expect(asker.gather({})).resolves.toStrictEqual([[agent]])
  })
})
