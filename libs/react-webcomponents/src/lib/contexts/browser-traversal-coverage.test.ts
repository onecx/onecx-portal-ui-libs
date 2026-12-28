import * as browserEntry from './browser-entry'
import { registerBrowserTraversal } from './browser-traversal'

const start = '/app/edit'
const target = '/app/list'

function traverse(url: string) {
  window.history.replaceState(null, '', url)
  window.dispatchEvent(new PopStateEvent('popstate', { state: null }))
}

async function flushGuards() {
  for (let i = 0; i < 8; i++) await Promise.resolve()
}

describe('browser traversal error handling', () => {
  beforeEach(() => {
    window.history.replaceState({ shell: 'entry' }, '', start)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('given a second participant claiming publication, does not publish twice', async () => {
    const first = jest.fn()
    const second = jest.fn()
    const unregisterFirst = registerBrowserTraversal({
      begin: () => [Promise.resolve(true)],
      settle: ({ claimPublication }) => claimPublication(first),
    })
    const unregisterSecond = registerBrowserTraversal({
      begin: () => [Promise.resolve(true)],
      settle: ({ claimPublication }) => {
        expect(claimPublication(second)).toBe(false)
        return false
      },
    })

    traverse(target)
    await flushGuards()

    expect(first).toHaveBeenCalledTimes(1)
    expect(second).not.toHaveBeenCalled()
    unregisterFirst()
    unregisterSecond()
  })

  it('given a publication callback that throws, still reports the claim and settles the traversal', async () => {
    const end = jest.fn()
    const unregister = registerBrowserTraversal({
      begin: () => [Promise.resolve(true)],
      settle: ({ claimPublication }) =>
        claimPublication(() => {
          throw new Error('publish failed')
        }),
      end,
    })

    traverse(target)
    await flushGuards()

    expect(end).toHaveBeenCalledTimes(1)
    unregister()
  })

  it('given a participant whose settle throws, still ends the traversal for other participants', async () => {
    const end = jest.fn()
    const unregisterThrowing = registerBrowserTraversal({
      begin: () => [Promise.resolve(true)],
      settle: () => {
        throw new Error('settle failed')
      },
    })
    const unregisterOther = registerBrowserTraversal({
      begin: () => [Promise.resolve(true)],
      settle: () => true,
      end,
    })

    traverse(target)
    await flushGuards()

    expect(end).toHaveBeenCalled()
    unregisterThrowing()
    unregisterOther()
  })

  it('given a participant whose end throws, keeps notifying the remaining participants', async () => {
    const end = jest.fn()
    const unregisterThrowing = registerBrowserTraversal({
      begin: () => [Promise.resolve(true)],
      settle: () => true,
      end: () => {
        throw new Error('end failed')
      },
    })
    const unregisterOther = registerBrowserTraversal({
      begin: () => [Promise.resolve(true)],
      settle: () => true,
      end,
    })

    traverse(target)
    await flushGuards()

    expect(end).toHaveBeenCalled()
    unregisterThrowing()
    unregisterOther()
  })

  it('given a failing browser entry read after the guards, restores the agreed location', async () => {
    const readSpy = jest.spyOn(browserEntry, 'readBrowserEntry')
    const unregister = registerBrowserTraversal({
      begin: () => {
        readSpy.mockImplementationOnce(() => {
          throw new Error('read failed')
        })
        return [Promise.resolve(true)]
      },
      settle: () => true,
    })

    traverse(target)
    await flushGuards()

    expect(window.location.pathname).toBe(start)
    unregister()
  })

  it('given a participant removed twice, ignores the second removal', () => {
    const unregister = registerBrowserTraversal({ begin: () => [], settle: () => true })

    unregister()
    expect(() => unregister()).not.toThrow()
  })
})
