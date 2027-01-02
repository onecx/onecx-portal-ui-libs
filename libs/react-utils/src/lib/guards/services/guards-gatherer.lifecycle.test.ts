import { createActiveGatherer, createGatherer, createParticipant, destroyGatherers } from './guards-gatherer.spec-setup'

const NOT_ACTIVE = 'Guards gatherer is not active'

describe('GuardsGatherer which is not active', () => {
  afterEach(destroyGatherers)

  it('given a new gatherer, when a URL is gathered, then it throws not active', () => {
    const { gatherer } = createGatherer()

    expect(() => gatherer.gather({ url: '/a' })).toThrow(NOT_ACTIVE)
  })

  it('given a new gatherer, when a route is resolved, then it throws not active', () => {
    const { gatherer } = createGatherer()

    expect(() => gatherer.resolveRoute('/a', true)).toThrow(NOT_ACTIVE)
  })

  it('given a deactivated gatherer, when a URL is gathered, then it throws not active', () => {
    const { gatherer } = createActiveGatherer()

    gatherer.deactivate()

    expect(() => gatherer.gather({ url: '/a' })).toThrow(NOT_ACTIVE)
  })

  it('given a deactivated gatherer, when a route is resolved, then it throws not active', () => {
    const { gatherer } = createActiveGatherer()

    gatherer.deactivate()

    expect(() => gatherer.resolveRoute('/a', true)).toThrow(NOT_ACTIVE)
  })

  it('given a new gatherer, when it is deactivated or destroyed, then nothing fails', () => {
    const { gatherer } = createGatherer()

    expect(() => {
      gatherer.deactivate()
      gatherer.destroy()
    }).not.toThrow()
  })
})

describe('GuardsGatherer activation', () => {
  afterEach(destroyGatherers)

  it('given an active gatherer, when it is activated again, then it answers a check only once', async () => {
    const { gatherer, navigate } = createActiveGatherer()
    gatherer.activate()

    const answers = createParticipant().participant.gather({ url: '/a' })
    await vi.waitFor(() => expect(navigate).toHaveBeenCalled())
    gatherer.resolveRoute('/a', true)

    await expect(answers).resolves.toEqual([true])
  })

  it('given a destroyed gatherer, when a check is requested, then it takes no part', async () => {
    const { gatherer, navigate } = createActiveGatherer()

    gatherer.destroy()

    await expect(createParticipant().participant.gather({ url: '/a' })).resolves.toEqual([])
    expect(navigate).not.toHaveBeenCalled()
  })

  it('given a deactivated gatherer, when a check is requested, then it takes no part', async () => {
    const { gatherer, navigate } = createActiveGatherer()

    gatherer.deactivate()

    await expect(createParticipant().participant.gather({ url: '/a' })).resolves.toEqual([])
    expect(navigate).not.toHaveBeenCalled()
  })

  it('given a deactivated gatherer, when it is activated again, then it answers new checks', async () => {
    const { gatherer, navigate } = createActiveGatherer()
    gatherer.deactivate()
    gatherer.activate()

    const answers = createParticipant().participant.gather({ url: '/a' })
    await vi.waitFor(() => expect(navigate).toHaveBeenCalled())
    gatherer.resolveRoute('/a', true)

    await expect(answers).resolves.toEqual([true])
  })
})

describe('GuardsGatherer deactivation with pending checks', () => {
  afterEach(destroyGatherers)

  it('given several pending checks, when it is deactivated, then every check is answered with false', async () => {
    const { gatherer, navigate } = createActiveGatherer()
    const { participant } = createParticipant()
    const first = participant.gather({ url: '/first' })
    const second = participant.gather({ url: '/second' })
    await vi.waitFor(() => expect(navigate).toHaveBeenCalledTimes(2))

    gatherer.deactivate()

    await expect(first).resolves.toEqual([false])
    await expect(second).resolves.toEqual([false])
  })

  it('given a navigation which deactivates the gatherer, when a check is requested, then it is answered with false', async () => {
    const navigate = vi.fn()
    const { gatherer } = createActiveGatherer(navigate)
    navigate.mockImplementation(() => gatherer.deactivate())

    await expect(createParticipant().participant.gather({ url: '/a' })).resolves.toEqual([false])
  })
})
