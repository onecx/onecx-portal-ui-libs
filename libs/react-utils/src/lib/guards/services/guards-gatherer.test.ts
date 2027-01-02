import { GUARD_CHECK, GUARD_CHECK_KEY } from '../model/guard-navigation.model'
import { createActiveGatherer, createParticipant, destroyGatherers } from './guards-gatherer.spec-setup'

const navigatedTo = (navigate: ReturnType<typeof vi.fn>) =>
  vi.waitFor(() => expect(navigate).toHaveBeenCalled(), { interval: 5 })

describe('GuardsGatherer checks requested by another application', () => {
  afterEach(destroyGatherers)

  it('given an active gatherer, when a check is requested, then it navigates to the URL with a guard check state', async () => {
    const { navigate } = createActiveGatherer()

    void createParticipant().participant.gather({ url: 'app/page/' })
    await navigatedTo(navigate)

    expect(navigate).toHaveBeenCalledWith('/app/page', {
      state: { [GUARD_CHECK]: true, [GUARD_CHECK_KEY]: expect.any(String) },
      replace: true,
    })
  })

  it('given the root URL, when a check is requested, then it navigates to the root', async () => {
    const { navigate } = createActiveGatherer()

    void createParticipant().participant.gather({ url: '/' })
    await navigatedTo(navigate)

    expect(navigate).toHaveBeenCalledWith('/', expect.anything())
  })

  it('given two checks of one URL, when each navigates, then the states carry different keys', async () => {
    const { gatherer, navigate } = createActiveGatherer()
    const { participant } = createParticipant()
    const first = participant.gather({ url: '/a' })
    await navigatedTo(navigate)
    gatherer.resolveRoute('/a', true)
    await first

    void participant.gather({ url: '/a' })
    await vi.waitFor(() => expect(navigate).toHaveBeenCalledTimes(2))

    const [firstKey, secondKey] = navigate.mock.calls.map(([, options]) => options.state[GUARD_CHECK_KEY])
    expect(secondKey).not.toBe(firstKey)
  })

  it('given a pending check, when its route is resolved, then the requester gets the answer', async () => {
    const { gatherer, navigate } = createActiveGatherer()
    const answers = createParticipant().participant.gather({ url: '/a' })
    await navigatedTo(navigate)

    gatherer.resolveRoute('a/', true)

    await expect(answers).resolves.toEqual([true])
  })

  it('given a pending check, when another route is resolved, then the check stays pending', async () => {
    const { gatherer, navigate } = createActiveGatherer()
    const answers = createParticipant().participant.gather({ url: '/a' })
    await navigatedTo(navigate)

    gatherer.resolveRoute('/b', true)
    gatherer.resolveRoute('/a', false)

    await expect(answers).resolves.toEqual([false])
  })
})

describe('GuardsGatherer checks requested by the application itself', () => {
  afterEach(destroyGatherers)

  it('given another application, when a URL is gathered, then it receives the normalized URL', async () => {
    // the other application has to subscribe first, to receive the request before the publication resolves
    const { answer } = createParticipant()
    const { gatherer } = createActiveGatherer()
    const request = { url: 'app/page/' }

    await expect(gatherer.gather(request)).resolves.toEqual([true])

    expect(answer).toHaveBeenCalledWith({ url: '/app/page' })
    expect(request).toEqual({ url: 'app/page/' })
  })
})
