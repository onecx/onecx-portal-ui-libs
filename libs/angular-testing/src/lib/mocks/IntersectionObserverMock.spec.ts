import { IntersectionObserverMock, ensureIntersectionObserverMockExists } from './IntersectionObserverMock'

describe('IntersectionObserverMock', () => {
  beforeEach(() => {
    jest.useFakeTimers()
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('reports the observed target as intersecting via the callback', () => {
    const callback = jest.fn()
    const observer = new IntersectionObserverMock(callback, {})
    const target = document.createElement('div')
    jest.spyOn(target, 'getBoundingClientRect').mockReturnValue({ width: 10, height: 20 } as DOMRect)

    observer.observe(target)
    expect(observer.takeRecords()).toHaveLength(1)

    jest.runAllTimers()

    expect(callback).toHaveBeenCalledWith(
      [
        {
          boundingClientRect: { width: 10, height: 20 },
          intersectionRatio: 1,
          isIntersecting: true,
          target,
        },
      ],
      observer
    )
    expect(observer.takeRecords()).toHaveLength(1)
  })

  it('removes a single target via unobserve and everything via disconnect', () => {
    const observer = new IntersectionObserverMock(jest.fn(), {})
    const first = document.createElement('div')
    const second = document.createElement('span')
    observer.observe(first)
    observer.observe(second)

    observer.unobserve(first)
    expect(observer.takeRecords().map((entry) => entry.target)).toEqual([second])

    observer.disconnect()
    expect(observer.takeRecords()).toEqual([])
  })
})

describe('ensureIntersectionObserverMockExists', () => {
  const originalIntersectionObserver = global.IntersectionObserver

  afterEach(() => {
    ;(global as any).IntersectionObserver = originalIntersectionObserver
  })

  it('installs the mock when IntersectionObserver is missing', () => {
    delete (global as any).IntersectionObserver

    ensureIntersectionObserverMockExists()

    expect(global.IntersectionObserver).toBe(IntersectionObserverMock)
  })

  it('keeps an existing mock and is idempotent', () => {
    ensureIntersectionObserverMockExists()

    const installed = global.IntersectionObserver

    ensureIntersectionObserverMockExists()

    expect(global.IntersectionObserver).toBe(installed)
  })
})
