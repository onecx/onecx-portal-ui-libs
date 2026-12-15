import { GuardsNavigationStateController } from './guards-navigation-controller'
import { GuardsGatherer } from './guards-gatherer'
import { GUARD_CHECK, GUARD_CHECK_KEY } from '../model/guard-navigation.model'

const gatherMock = jest.fn()
const destroyMock = jest.fn()

jest.mock('@onecx/accelerator', () => {
  const actual = jest.requireActual('@onecx/accelerator')

  return {
    ...actual,
    Gatherer: jest.fn().mockImplementation((_name, _count, callback) => ({
      gather: gatherMock,
      destroy: destroyMock,
      callback,
    })),
  }
})

describe('GuardsGatherer', () => {
  const navigate = jest.fn()

  beforeEach(() => {
    gatherMock.mockReset()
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

    const promise = (gatherer as any).executeGuardsCallback({ url: '/test' })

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

  it('gather throws not active when called after deactivation', () => {
    const gatherer = new GuardsGatherer(navigate)
    gatherer.activate()
    gatherer.deactivate()

    // gather() short-circuits before reaching the internal gatherer.
    expect(() => gatherer.gather({ url: '/test' })).toThrow('Guards gatherer is not active')

    // The promise executor inside executeGuardsCallback also refuses to
    // register a resolver once the gatherer is deactivated. Deactivation is
    // triggered synchronously from within navigate, so the executor's
    // not-active check is reached after the state was cleared. The throw
    // happens inside the promise executor and surfaces as a rejected check.
    const racingGatherer = new GuardsGatherer(() => {
      racingGatherer.deactivate()
    })
    racingGatherer.activate()
    const racingCheck = (racingGatherer as any).executeGuardsCallback({ url: '/race' }).then(
      () => undefined,
      (error: Error) => error
    )
    return expect(racingCheck).resolves.toMatchObject({ message: 'Guards gatherer is not active' })
  })

  it('resolves pending checks with false when deactivating', async () => {
    const gatherer = new GuardsGatherer(navigate)
    gatherer.activate()

    const promise = (gatherer as any).executeGuardsCallback({ url: '/pending' })

    gatherer.deactivate()

    await expect(promise).resolves.toBe(false)
  })

  it('resolves all pending checks with false when deactivating', async () => {
    const gatherer = new GuardsGatherer(navigate)
    gatherer.activate()

    const first = (gatherer as any).executeGuardsCallback({ url: '/first' })
    const second = (gatherer as any).executeGuardsCallback({ url: '/second' })
    const third = (gatherer as any).executeGuardsCallback({ url: '/third' })

    gatherer.deactivate()

    await expect(first).resolves.toBe(false)
    await expect(second).resolves.toBe(false)
    await expect(third).resolves.toBe(false)
  })

  it('resolveRoute throws not active after deactivation settles the checks', () => {
    const gatherer = new GuardsGatherer(navigate)
    gatherer.activate()
    void (gatherer as any).executeGuardsCallback({ url: '/pending' })

    gatherer.deactivate()

    expect(() => gatherer.resolveRoute('/pending', true)).toThrow('Guards gatherer is not active')
  })

  it('activates with an empty check map after deactivation (StrictMode re-activation)', async () => {
    const gatherer = new GuardsGatherer(navigate)
    gatherer.activate()
    const promise = (gatherer as any).executeGuardsCallback({ url: '/pending' })
    gatherer.deactivate()
    await expect(promise).resolves.toBe(false)

    gatherer.activate()

    // The pending check from the first activation is gone; a new check on the
    // same URL starts pending again and resolves with its own response.
    const secondPromise = (gatherer as any).executeGuardsCallback({ url: '/pending' })
    let resolved: boolean | undefined
    void secondPromise.then((result: boolean) => (resolved = result))
    gatherer.resolveRoute('/pending', true)
    await Promise.resolve()
    expect(resolved).toBe(true)
  })

  it('destroys the internal gatherer only once when destroy follows deactivate', () => {
    const gatherer = new GuardsGatherer(navigate)
    gatherer.activate()

    gatherer.deactivate()
    gatherer.destroy()

    expect(destroyMock).toHaveBeenCalledTimes(1)
  })
})
