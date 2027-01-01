import { AiAgentGatherer } from '../gatherers/ai-agent/v1/ai-agent.gatherer'
import type { AiAgentRequest, AiAgentResponse } from '../gatherers/ai-agent/v1/ai-agent.model'
import { consumerAiAgentProvider, OneCXAiAgentService } from './ai-agent.service'

const logger = vi.hoisted(() => ({ debug: vi.fn(), warn: vi.fn() }))
vi.mock('../utils/logger.utils', () => ({
  createLogger: (location: string) => ({
    debug: (...args: unknown[]) => logger.debug(location, ...args),
    warn: (...args: unknown[]) => logger.warn(location, ...args),
  }),
}))

const first: AiAgentResponse = { id: 'a1', name: 'Agent 1' }
const second: AiAgentResponse = { id: 'a2', name: 'Agent 2' }

const gatherers: AiAgentGatherer[] = []
const services: OneCXAiAgentService[] = []

function createProvider(agents: AiAgentResponse[] | null) {
  const answer = vi.fn((_request: AiAgentRequest) => Promise.resolve(agents))
  const gatherer = new AiAgentGatherer(answer)
  gatherers.push(gatherer)
  return { gatherer, answer }
}

function createService(): OneCXAiAgentService {
  const service = new OneCXAiAgentService()
  services.push(service)
  return service
}

// The asking instance is created last: Node delivers channel messages in creation order of the receivers.
describe('OneCXAiAgentService', () => {
  afterEach(() => {
    gatherers.splice(0).forEach((gatherer) => gatherer.destroy())
    services.splice(0).forEach((service) => service.destroy())
    vi.clearAllMocks()
  })

  it('given a request, when agents are requested, then the providers receive it unchanged', async () => {
    const provider = createProvider([])
    const service = createService()

    await service.getAgents({ appId: 'app-1' })

    expect(provider.answer).toHaveBeenCalledWith({ appId: 'app-1' })
  })

  it('given no request, when agents are requested, then the providers receive an empty request', async () => {
    const provider = createProvider([])
    const service = createService()

    await service.getAgents()

    expect(provider.answer).toHaveBeenCalledWith({})
  })

  it('given several providers and one declining, when agents are requested, then all agents are merged', async () => {
    createProvider(null)
    createProvider([first])
    createProvider([second])
    const service = createService()

    await expect(service.getAgents()).resolves.toStrictEqual([first, second])
  })

  it('given agents with the same id, when agents are requested, then the first occurrence is kept', async () => {
    createProvider([first])
    createProvider([{ id: 'a1', name: 'Duplicate' }, second])
    const service = createService()

    await expect(service.getAgents()).resolves.toStrictEqual([first, second])
  })

  it('given no provider, when agents are requested, then an empty list is returned', async () => {
    await expect(createService().getAgents()).resolves.toStrictEqual([])
  })

  it('given no provider, when agents are requested, then a warning with the request is logged', async () => {
    await createService().getAgents({ appId: 'app-1' })

    const warning = expect.stringContaining('No AI provider')
    expect(logger.warn).toHaveBeenCalledWith('OneCXAiAgentService', warning, { appId: 'app-1' })
  })

  it('given a provider with agents, when agents are requested, then no warning is logged', async () => {
    createProvider([first])

    await createService().getAgents()

    expect(logger.warn).not.toHaveBeenCalled()
  })

  it('given a provider with agents, when agents are requested, then request and result count are debug logged', async () => {
    createProvider([first])

    await createService().getAgents({ appId: 'app-1' })

    expect(logger.debug).toHaveBeenCalledWith('OneCXAiAgentService', 'getAgents', { appId: 'app-1' })
    expect(logger.debug).toHaveBeenCalledWith('OneCXAiAgentService', 'getAgents resolved', 1)
  })

  it('given a service, when another application gathers agents, then the service declines', async () => {
    createService()
    const asker = createProvider([])

    await expect(asker.gatherer.gather({})).resolves.toStrictEqual([null])
  })

  it('given a destroyed service, when another application gathers agents, then the service does not answer', async () => {
    createService().destroy()
    createProvider([first])
    const asker = createProvider([])

    await expect(asker.gatherer.gather({})).resolves.toStrictEqual([[first]])
  })
})

describe('consumerAiAgentProvider', () => {
  it('given a request, when the consumer is asked for agents, then it declines with null', async () => {
    await expect(consumerAiAgentProvider({ appId: 'app-1' })).resolves.toBeNull()
  })
})
