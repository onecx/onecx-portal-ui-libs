import { AiCompletionGatherer } from '../gatherers/ai-completion/v1/ai-completion.gatherer'
import type { AiCompletionRequest, AiCompletionResponse } from '../gatherers/ai-completion/v1/ai-completion.model'
import { consumerAiCompletionProvider, OneCXAiCompletionService } from './ai-completion.service'

const logger = vi.hoisted(() => ({ debug: vi.fn() }))
vi.mock('../utils/logger.utils', () => ({
  createLogger: (location: string) => ({
    debug: (...args: unknown[]) => logger.debug(location, ...args),
  }),
}))

const request: AiCompletionRequest = {
  agent: { id: 'agent-1', name: 'Agent' },
  aiContext: ['context-1'],
  message: 'Hello',
  systemPrompt: 'System prompt',
}
const noProvider = 'No AI provider responded to the completion request'

const gatherers: AiCompletionGatherer[] = []
const services: OneCXAiCompletionService[] = []

function createProvider(response: AiCompletionResponse | null) {
  const answer = vi.fn((_request: AiCompletionRequest) => Promise.resolve(response))
  const gatherer = new AiCompletionGatherer(answer)
  gatherers.push(gatherer)
  return { gatherer, answer }
}

function createService(): OneCXAiCompletionService {
  const service = new OneCXAiCompletionService()
  services.push(service)
  return service
}

// The asking instance is created last: Node delivers channel messages in creation order of the receivers.
describe('OneCXAiCompletionService', () => {
  afterEach(() => {
    gatherers.splice(0).forEach((gatherer) => gatherer.destroy())
    services.splice(0).forEach((service) => service.destroy())
    vi.clearAllMocks()
  })

  it('given a provider, when a completion is requested, then the provider receives the request unchanged', async () => {
    const provider = createProvider({ message: 'answer' })
    const service = createService()

    await service.getCompletion(request)

    expect(provider.answer).toHaveBeenCalledWith(request)
  })

  it('given several providers, when a completion is requested, then the first answer is returned', async () => {
    createProvider(null)
    createProvider({ message: 'first' })
    createProvider({ message: 'second' })
    const service = createService()

    await expect(service.getCompletion(request)).resolves.toStrictEqual({ message: 'first' })
  })

  it('given a provider, when a completion is requested, then request and answer are debug logged', async () => {
    createProvider({ message: 'answer' })

    await createService().getCompletion(request)

    expect(logger.debug).toHaveBeenCalledWith('OneCXAiCompletionService', 'getCompletion', request)
    const answer = { message: 'answer' }
    expect(logger.debug).toHaveBeenCalledWith('OneCXAiCompletionService', 'getCompletion resolved', answer)
  })

  it('given only declining providers, when a completion is requested, then it fails', async () => {
    createProvider(null)
    const service = createService()

    await expect(service.getCompletion(request)).rejects.toThrow(noProvider)
  })

  it('given no provider, when a completion is requested, then it fails', async () => {
    await expect(createService().getCompletion(request)).rejects.toThrow(noProvider)
  })

  it('given a service, when another application gathers completions, then the service declines', async () => {
    createService()
    const asker = createProvider(null)

    await expect(asker.gatherer.gather(request)).resolves.toStrictEqual([null])
  })

  it('given a destroyed service, when another application gathers completions, then the service does not answer', async () => {
    createService().destroy()
    createProvider({ message: 'other' })
    const asker = createProvider(null)

    await expect(asker.gatherer.gather(request)).resolves.toStrictEqual([{ message: 'other' }])
  })
})

describe('consumerAiCompletionProvider', () => {
  it('given a request, when the consumer is asked for a completion, then it declines with null', async () => {
    await expect(consumerAiCompletionProvider(request)).resolves.toBeNull()
  })
})
