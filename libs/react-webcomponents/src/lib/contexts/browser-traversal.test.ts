import { isBrowserTraversalPending, registerBrowserTraversal, rememberBrowserEntry } from './browser-traversal'

const start = '/app/edit'
const target = '/app/list'

function traverse(url: string) {
  window.history.replaceState(null, '', url)
  window.dispatchEvent(new PopStateEvent('popstate', { state: null }))
}

async function flushGuards() {
  await Promise.resolve()
  await Promise.resolve()
  await Promise.resolve()
  await Promise.resolve()
  await Promise.resolve()
}

describe('browser traversal coordination', () => {
  beforeEach(() => {
    window.history.replaceState({ shell: 'entry' }, '', start)
  })

  it('given a denied traversal to an entry without an index, replaces it with the agreed location', async () => {
    const settle = jest.fn(() => true)
    const unregister = registerBrowserTraversal({ begin: () => [Promise.resolve(false)], settle })

    traverse(target)
    await flushGuards()

    expect(window.location.pathname).toBe(start)
    expect(window.history.state).toEqual({ shell: 'entry' })
    expect(settle).not.toHaveBeenCalled()
    unregister()
  })
})

describe('browser traversal coordination', () => {
  beforeEach(() => {
    window.history.replaceState({ shell: 'entry' }, '', start)
  })
  it('given a rejected guard check, restores the agreed location', async () => {
    const unregister = registerBrowserTraversal({
      begin: () => [Promise.reject(new Error('guard failed'))],
      settle: () => true,
    })

    traverse(target)
    await flushGuards()
    await flushGuards()

    expect(window.location.pathname).toBe(start)
    unregister()
  })
})

describe('browser traversal coordination', () => {
  beforeEach(() => {
    window.history.replaceState({ shell: 'entry' }, '', start)
  })
  it('given a participant that throws, restores the agreed location', async () => {
    const unregister = registerBrowserTraversal({
      begin: () => {
        throw new Error('guard setup failed')
      },
      settle: () => true,
    })

    traverse(target)
    await flushGuards()

    expect(window.location.pathname).toBe(start)
    unregister()
  })
})

describe('browser traversal coordination', () => {
  beforeEach(() => {
    window.history.replaceState({ shell: 'entry' }, '', start)
  })
  it('given allowing asynchronous guards, settles all routers and selects one publisher', async () => {
    let resolveGuard: (allowed: boolean) => void = () => undefined
    const decision = new Promise<boolean>((resolve) => {
      resolveGuard = resolve
    })
    const first = jest.fn(() => true)
    const second = jest.fn(() => true)
    const unregisterFirst = registerBrowserTraversal({ begin: () => [decision], settle: first })
    const unregisterSecond = registerBrowserTraversal({ begin: () => [], settle: second })

    traverse(target)
    expect(first).not.toHaveBeenCalled()
    resolveGuard(true)
    await flushGuards()

    expect(window.location.pathname).toBe(target)
    expect(first).toHaveBeenCalledWith(expect.objectContaining({ publish: true }))
    expect(second).toHaveBeenCalledWith(expect.objectContaining({ publish: false }))
    unregisterFirst()
    unregisterSecond()
  })
})

describe('browser traversal coordination', () => {
  beforeEach(() => {
    window.history.replaceState({ shell: 'entry' }, '', start)
  })
  it('given an unsettled traversal, reports it as pending until its guard completes', async () => {
    let resolve: (value: boolean) => void = () => undefined
    const verdict = new Promise<boolean>((complete) => {
      resolve = complete
    })
    const unregister = registerBrowserTraversal({ begin: () => [verdict], settle: () => true })

    traverse(target)
    expect(isBrowserTraversalPending()).toBe(true)
    resolve(false)
    await flushGuards()

    expect(isBrowserTraversalPending()).toBe(false)
    unregister()
  })
})

describe('browser traversal coordination', () => {
  beforeEach(() => {
    window.history.replaceState({ shell: 'entry' }, '', start)
  })
  it('given a pending guard, a newer browser traversal supersedes its denial', async () => {
    let resolveFirst: (allowed: boolean) => void = () => undefined
    const firstDecision = new Promise<boolean>((resolve) => {
      resolveFirst = resolve
    })
    const begin = jest
      .fn()
      .mockReturnValueOnce([firstDecision])
      .mockReturnValueOnce([Promise.resolve(true)])
    const settle = jest.fn(() => true)
    const unregister = registerBrowserTraversal({ begin, settle })

    traverse(target)
    traverse('/app/newer')
    await flushGuards()
    resolveFirst(false)
    await flushGuards()

    expect(window.location.pathname).toBe('/app/newer')
    expect(settle).toHaveBeenCalledTimes(1)
    unregister()
  })
})

describe('browser traversal coordination', () => {
  beforeEach(() => {
    window.history.replaceState({ shell: 'entry' }, '', start)
  })
  it('given a pending guard, a newer Shell navigation is not replaced by its denial', async () => {
    let resolveGuard: (allowed: boolean) => void = () => undefined
    const decision = new Promise<boolean>((resolve) => {
      resolveGuard = resolve
    })
    const unregister = registerBrowserTraversal({ begin: () => [decision], settle: () => true })

    traverse(target)
    window.history.replaceState(null, '', '/app/newer')
    rememberBrowserEntry()
    resolveGuard(false)
    await flushGuards()

    expect(window.location.pathname).toBe('/app/newer')
    unregister()
  })
})

describe('browser traversal coordination', () => {
  beforeEach(() => {
    window.history.replaceState({ shell: 'entry' }, '', start)
  })
  it('given the URL changes before a guard completes, requests a Shell check instead of settling it', async () => {
    let resolveGuard: (allowed: boolean) => void = () => undefined
    const decision = new Promise<boolean>((resolve) => {
      resolveGuard = resolve
    })
    const settle = jest.fn(() => true)
    const changed = jest.fn()
    const unregister = registerBrowserTraversal({ begin: () => [decision], settle, changed })

    traverse(target)
    window.history.replaceState(null, '', '/app/newer')
    resolveGuard(false)
    await flushGuards()

    expect(window.location.pathname).toBe('/app/newer')
    expect(settle).not.toHaveBeenCalled()
    expect(changed).toHaveBeenCalled()
    unregister()
  })
})

describe('browser traversal coordination', () => {
  beforeEach(() => {
    window.history.replaceState({ shell: 'entry' }, '', start)
  })
  it('given a pending traversal, an authorized app navigation supersedes it without settling its destination', async () => {
    let resolve: (allowed: boolean) => void = () => undefined
    const decision = new Promise<boolean>((complete) => {
      resolve = complete
    })
    const settle = jest.fn(() => true)
    const unregister = registerBrowserTraversal({ begin: () => [decision], settle })

    traverse(target)
    expect(settle).not.toHaveBeenCalled()
    window.history.pushState(null, '', '/app/newer')
    rememberBrowserEntry()
    resolve(true)
    await flushGuards()
    expect(window.location.pathname).toBe('/app/newer')
    expect(settle).not.toHaveBeenCalled()
    unregister()
  })

  it('given restoration fails, follows the actual browser location', async () => {
    let resolveGuard: (allowed: boolean) => void = () => undefined
    const decision = new Promise<boolean>((resolve) => {
      resolveGuard = resolve
    })
    const settle = jest.fn(() => true)
    const unregister = registerBrowserTraversal({ begin: () => [decision], settle })
    traverse(target)
    const replace = jest.spyOn(window.history, 'replaceState').mockImplementationOnce(() => {
      throw new Error('history unavailable')
    })

    resolveGuard(false)
    await flushGuards()

    expect(window.location.pathname).toBe(target)
    expect(settle).toHaveBeenCalledWith(expect.objectContaining({ publish: true }))
    replace.mockRestore()
    unregister()
  })
})
