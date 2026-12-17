import { MutationObserverMock, ensureMutationObserverMockExists } from './MutationObserverMock'

describe('MutationObserverMock', () => {
  let observer: MutationObserverMock

  beforeEach(() => {
    observer = new MutationObserverMock(jest.fn())
  })

  it('does nothing when observing, disconnecting or taking records', () => {
    expect(observer.observe()).toBeUndefined()
    expect(observer.disconnect()).toBeUndefined()
    expect(observer.takeRecords()).toEqual([])
  })

  it('calls the registered callback with the mutations when triggered', () => {
    const callback = jest.fn()
    const triggered = new MutationObserverMock(callback)
    const mutations = [{ type: 'childList' }]

    triggered.trigger(mutations)

    expect(callback).toHaveBeenCalledWith(mutations, triggered)
  })
})

describe('ensureMutationObserverMockExists', () => {
  const originalDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'MutationObserver')

  afterEach(() => {
    if (originalDescriptor) {
      Object.defineProperty(globalThis, 'MutationObserver', originalDescriptor)
    } else {
      delete (globalThis as any).MutationObserver
    }
  })

  it('keeps a usable native MutationObserver untouched', () => {
    class UsableMutationObserver {
      // eslint-disable-next-line @typescript-eslint/no-empty-function
      observe() {}
    }
    Object.defineProperty(globalThis, 'MutationObserver', {
      value: UsableMutationObserver,
      writable: true,
      configurable: true,
    })

    ensureMutationObserverMockExists()

    expect(globalThis.MutationObserver).toBe(UsableMutationObserver)
  })

  it('installs the mock when MutationObserver is missing', () => {
    delete (globalThis as any).MutationObserver

    ensureMutationObserverMockExists()

    expect(globalThis.MutationObserver).toBe(MutationObserverMock as unknown as typeof globalThis.MutationObserver)
  })

  it('installs the mock when MutationObserver is a function without a prototype', () => {
    const arrowMutationObserver: any = () => undefined
    Object.defineProperty(globalThis, 'MutationObserver', {
      value: arrowMutationObserver,
      writable: true,
      configurable: true,
    })

    ensureMutationObserverMockExists()

    expect(globalThis.MutationObserver).toBe(MutationObserverMock as unknown as typeof globalThis.MutationObserver)
  })

  it('installs the mock when MutationObserver has no usable observe', () => {
    class BrokenMutationObserver {}
    Object.defineProperty(globalThis, 'MutationObserver', {
      value: BrokenMutationObserver,
      writable: true,
      configurable: true,
    })

    ensureMutationObserverMockExists()

    expect(globalThis.MutationObserver).toBe(MutationObserverMock as unknown as typeof globalThis.MutationObserver)
  })
})
