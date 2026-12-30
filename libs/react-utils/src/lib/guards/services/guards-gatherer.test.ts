import { GuardsNavigationStateController } from './guards-navigation-controller'
import { GuardsGatherer } from './guards-gatherer'
import { GUARD_CHECK, GUARD_CHECK_KEY } from '../model/guard-navigation.model'

const { gatherMock, destroyMock, gatheredCallbacks } = vi.hoisted(() => ({
  gatherMock: vi.fn(),
  destroyMock: vi.fn(),
  gatheredCallbacks: [] as Array<(request: { url: string }) => Promise<boolean>>,
}))

vi.mock('@onecx/accelerator', async () => {
  const actual = await vi.importActual<typeof import('@onecx/accelerator')>('@onecx/accelerator')

  return {
    ...actual,
    Gatherer: vi.fn().mockImplementation(function (_name, _count, callback) {
      gatheredCallbacks.push(callback)
      return {
        gather: gatherMock,
        destroy: destroyMock,
      }
    }),
  }
})

// Registers a pending check by invoking the guard-check callback a fresh
// Gatherer instance received at construction, mirroring how a second
// participant's gather request reaches this instance in production.
function triggerGuardCheck(url: string): Promise<boolean> {
  const callback = gatheredCallbacks[gatheredCallbacks.length - 1]
  return callback({ url })
}

describe('GuardsGatherer', () => {
  const navigate = vi.fn()

  beforeEach(() => {
    gatherMock.mockReset()
    gatheredCallbacks.length = 0
    destroyMock.mockReset()
    navigate.mockReset()
  })

  it('throws when gather called before activation', () => {
    const gatherer = new GuardsGatherer(navigate)
    expect(() => gatherer.gather({ url: '/test' })).toThrow('Guards gatherer is not active')
  })

  it('normalizes urls when gathering', () => {
    const gatherer = new GuardsGatherer(navigate)
    gatherer.activate()
    gatherMock.mockResolvedValue(true)

    gatherer.gather({ url: 'test/' })

    expect(gatherMock).toHaveBeenCalledWith({ url: '/test' })
  })

  it('creates guard check navigation state on gather callback', async () => {
    const gatherer = new GuardsGatherer(navigate, new GuardsNavigationStateController())
    gatherer.activate()
    gatherer.gather({ url: '/anything' })

    const promise = triggerGuardCheck('/test')

    expect(navigate).toHaveBeenCalledWith('/test', expect.objectContaining({ replace: true }))
    const state = navigate.mock.calls[0][1].state
    expect(state[GUARD_CHECK]).toBe(true)
    expect(state[GUARD_CHECK_KEY]).toBeDefined()

    gatherer.resolveRoute('/test', true)
    await expect(promise).resolves.toBe(true)
  })

  it('deactivates gatherer', () => {
    const gatherer = new GuardsGatherer(navigate)
    gatherer.activate()
    gatherer.deactivate()

    expect(destroyMock).toHaveBeenCalled()
  })

  it('destroy() calls destroyMock on the internal gatherer', () => {
    const gatherer = new GuardsGatherer(navigate)
    gatherer.activate()
    gatherer.destroy()

    expect(destroyMock).toHaveBeenCalled()
  })

  it('throws when resolveRoute called before activation', () => {
    const gatherer = new GuardsGatherer(navigate)
    expect(() => gatherer.resolveRoute('/test', true)).toThrow('Guards gatherer is not active')
  })

  it('resolveRoute with unknown URL does not throw (no resolver registered)', () => {
    const gatherer = new GuardsGatherer(navigate)
    gatherer.activate()
    expect(() => gatherer.resolveRoute('/unknown', true)).not.toThrow()
  })

  it('does not throw when deactivating before activating', () => {
    const gatherer = new GuardsGatherer(navigate)
    expect(() => gatherer.deactivate()).not.toThrow()
  })

  it('given an active gatherer, when it is deactivated and gather is called, then it throws not active', () => {
    const gatherer = new GuardsGatherer(navigate)
    gatherer.activate()
    gatherer.deactivate()

    // gather() short-circuits before reaching the internal gatherer.
    expect(() => gatherer.gather({ url: '/test' })).toThrow('Guards gatherer is not active')
  })

  it('given a check registered synchronously during navigate, when the gatherer deactivates inside navigate, then the check rejects with not active', async () => {
    // Deactivation is triggered from within navigate, so the check promise
    // reaches the not-active guard after the state was cleared. The throw
    // happens inside the promise executor and surfaces as a rejected check.
    const racingGatherer = new GuardsGatherer(() => {
      racingGatherer.deactivate()
    })
    racingGatherer.activate()
    racingGatherer.gather({ url: '/anything' })

    const check = triggerGuardCheck('/race').then(
      () => undefined,
      (error: Error) => error
    )

    await expect(check).resolves.toMatchObject({ message: 'Guards gatherer is not active' })
  })

  it('given a pending guard check, when the gatherer is deactivated, then the check resolves with false', async () => {
    const gatherer = new GuardsGatherer(navigate)
    gatherer.activate()
    gatherer.gather({ url: '/anything' })
    const check = triggerGuardCheck('/pending')

    gatherer.deactivate()

    await expect(check).resolves.toBe(false)
  })

  it('given several pending guard checks, when the gatherer is deactivated, then all checks resolve with false', async () => {
    const gatherer = new GuardsGatherer(navigate)
    gatherer.activate()
    gatherer.gather({ url: '/anything' })
    const first = triggerGuardCheck('/first')
    const second = triggerGuardCheck('/second')
    const third = triggerGuardCheck('/third')

    gatherer.deactivate()

    await expect(first).resolves.toBe(false)
    await expect(second).resolves.toBe(false)
    await expect(third).resolves.toBe(false)
  })

  it('given a deactivated gatherer that settled its checks, when resolveRoute is called, then it throws not active', async () => {
    const gatherer = new GuardsGatherer(navigate)
    gatherer.activate()
    gatherer.gather({ url: '/anything' })
    const check = triggerGuardCheck('/pending')

    gatherer.deactivate()
    await expect(check).resolves.toBe(false)

    expect(() => gatherer.resolveRoute('/pending', true)).toThrow('Guards gatherer is not active')
  })

  it('given a deactivated gatherer, when it is activated again, then the old check is gone and a new check resolves independently', async () => {
    const gatherer = new GuardsGatherer(navigate)
    gatherer.activate()
    gatherer.gather({ url: '/anything' })
    const firstCheck = triggerGuardCheck('/pending')
    gatherer.deactivate()
    await expect(firstCheck).resolves.toBe(false)

    // The pending check from the first activation is gone; a new check on the
    // same URL starts pending again and resolves with its own response.
    gatherer.activate()
    gatherer.gather({ url: '/anything' })
    const secondCheck = triggerGuardCheck('/pending')
    gatherer.resolveRoute('/pending', true)

    await expect(secondCheck).resolves.toBe(true)
  })

  it('given a deactivated gatherer, when destroy follows deactivate, then the internal gatherer is destroyed only once', () => {
    const gatherer = new GuardsGatherer(navigate)
    gatherer.activate()

    gatherer.deactivate()
    gatherer.destroy()

    expect(destroyMock).toHaveBeenCalledTimes(1)
  })
})
