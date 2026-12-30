import { OneCXAiAgentService, consumerAiAgentProvider } from './ai-agent.service'
import type { Mock } from 'vitest'
import type { AiAgentRequest, AiAgentResponse } from '../gatherers/ai-agent/v1/ai-agent.model'

const { createGathererMock } = vi.hoisted(() => ({
  createGathererMock: () => {
    const gather = vi.fn()
    const destroy = vi.fn()
    return { gather, destroy }
  },
}))

vi.mock('../gatherers/ai-agent/v1/ai-agent.gatherer', () => ({
  AiAgentGatherer: vi.fn().mockImplementation(function () {
    return createGathererMock()
  }),
}))

const sampleRequest: AiAgentRequest = { appId: 'app-1' }

describe('OneCXAiAgentService', () => {
  let service: OneCXAiAgentService
  let gathererMock: { gather: Mock; destroy: Mock }

  const getGathererMock = (instance: OneCXAiAgentService) =>
    (instance as unknown as { aiAgentGatherer: { gather: Mock; destroy: Mock } }).aiAgentGatherer

  beforeEach(() => {
    service = new OneCXAiAgentService()
    gathererMock = getGathererMock(service)
  })

  it('should reject with a TIMEOUT error when the gatherer never answers', async () => {
    vi.useFakeTimers()
    try {
      gathererMock.gather.mockReturnValue(new Promise(() => undefined))
      const pending = service.getAgents(sampleRequest)
      const assertion = expect(pending).rejects.toMatchObject({ code: 'TIMEOUT' })
      vi.advanceTimersByTime(15000)
      await assertion
    } finally {
      vi.useRealTimers()
    }
  })

  it('should create the aiAgentGatherer during construction', () => {
    expect(gathererMock).toBeTruthy()
    expect(getGathererMock(new OneCXAiAgentService())).not.toBe(gathererMock)
  })

  it('should forward the request unchanged to gatherer.gather', async () => {
    gathererMock.gather.mockResolvedValue([])

    await service.getAgents(sampleRequest)

    expect(gathererMock.gather).toHaveBeenCalledTimes(1)
    expect(gathererMock.gather).toHaveBeenCalledWith(sampleRequest)
  })

  it('should use an empty request when none is given', async () => {
    gathererMock.gather.mockResolvedValue([])

    await service.getAgents()

    expect(gathererMock.gather).toHaveBeenCalledWith({})
  })

  it('should merge agents of all providers and skip null responses', async () => {
    const first: AiAgentResponse = { id: 'a1', name: 'Agent 1' }
    const second: AiAgentResponse = { id: 'a2', name: 'Agent 2' }
    gathererMock.gather.mockResolvedValue([null, [first], null, [second]])

    const result = await service.getAgents(sampleRequest)

    expect(result).toEqual([first, second])
  })

  it('should de-duplicate agents by id and keep the first occurrence', async () => {
    const original: AiAgentResponse = { id: 'a1', name: 'Original' }
    const duplicate: AiAgentResponse = { id: 'a1', name: 'Duplicate' }
    gathererMock.gather.mockResolvedValue([[original], [duplicate, { id: 'a2', name: 'Agent 2' }]])

    const result = await service.getAgents(sampleRequest)

    expect(result).toEqual([original, { id: 'a2', name: 'Agent 2' }])
  })

  it('should return an empty list when no provider responds', async () => {
    gathererMock.gather.mockResolvedValue([null, null])

    expect(await service.getAgents(sampleRequest)).toEqual([])
  })

  it('should return an empty list when the gatherer returns no responses at all', async () => {
    gathererMock.gather.mockResolvedValue([])

    expect(await service.getAgents(sampleRequest)).toEqual([])
  })

  it('should destroy the gatherer on destroy', () => {
    service.destroy()

    expect(gathererMock.destroy).toHaveBeenCalledTimes(1)
  })
})

describe('consumerAiAgentProvider', () => {
  it('should decline to contribute (return null) for any request', async () => {
    const result = await consumerAiAgentProvider(sampleRequest)

    expect(result).toBeNull()
  })
})
