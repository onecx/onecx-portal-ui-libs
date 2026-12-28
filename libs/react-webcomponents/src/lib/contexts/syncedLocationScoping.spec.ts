import { act, screen } from '@testing-library/react'
import {
  base,
  follow,
  mfe,
  mockListeners,
  mockPublished,
  mount,
  resetScopingFixture,
} from '../../../test-support/synced-location-scoping.fixture'

function setupUnresolvedBaseScenarios() {
  beforeEach(resetScopingFixture)
  afterEach(() => {
    jest.useRealTimers()
  })
}

describe('routing while an app base is unresolved', () => {
  setupUnresolvedBaseScenarios()
  it.each(['/app/other-app/page', '/app/sample-app-two/page'])(
    'given an early foreign shell location %s, when the base resolves, then the app keeps its page',
    (url) => {
      const currentMfe$ = mount('app')
      follow(url)
      expect(screen.queryByText(base)).toBeNull()
      act(() => currentMfe$.next(mfe))
      expect(screen.getByText(base)).toBeTruthy()
    }
  )
})

describe('routing while an app base is unresolved', () => {
  setupUnresolvedBaseScenarios()
  it('given an early in-scope shell location, when the base resolves, then the app follows it', () => {
    const currentMfe$ = mount('app')
    follow(`${base}/page?tab=details#part`)
    act(() => currentMfe$.next(mfe))
    expect(screen.getByText(`${base}/page?tab=details#part`)).toBeTruthy()
  })
})

describe('routing while an app base is unresolved', () => {
  setupUnresolvedBaseScenarios()
  it('given an early location followed by the initial URL, when the base resolves, then the latest URL wins', () => {
    const currentMfe$ = mount('app')
    follow(`${base}/page`)
    follow(base)
    act(() => currentMfe$.next(mfe))
    expect(screen.getByText(base)).toBeTruthy()
  })
})

describe('routing while an app base is unresolved', () => {
  setupUnresolvedBaseScenarios()
  it('given an early foreign browser traversal, announces it once while the app keeps its page', () => {
    const currentMfe$ = mount('app')
    act(() => {
      window.history.pushState({}, '', '/app/other-app/page?tab=details#part')
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    expect(mockPublished).toEqual([{ url: 'other-app/page?tab=details#part', isFirst: false }])
    act(() => currentMfe$.next(mfe))
    expect(screen.getByText(base)).toBeTruthy()
    expect(mockPublished).toEqual([{ url: 'other-app/page?tab=details#part', isFirst: false }])
  })
})

describe('routing while an app base is unresolved', () => {
  setupUnresolvedBaseScenarios()
  it('given an unresolved app follows a foreign shell URL, announces a return to its original URL', () => {
    const currentMfe$ = mount('app')
    follow('/app/other-app/page')
    act(() => {
      window.history.replaceState(null, '', base)
      window.dispatchEvent(new PopStateEvent('popstate'))
    })

    expect(mockPublished).toEqual([{ url: 'sample-app', isFirst: false }])
    act(() => currentMfe$.next(mfe))
    expect(screen.getByText(base)).toBeTruthy()
    expect(mockPublished).toEqual([{ url: 'sample-app', isFirst: false }])
  })
})

describe('routing while an app base is unresolved', () => {
  setupUnresolvedBaseScenarios()
  it('given an unresolved app and remote, announces a return to the original URL once', () => {
    const currentMfe$ = mount('app')
    mount('remote')
    follow('/app/other-app/page')
    act(() => {
      window.history.replaceState(null, '', base)
      window.dispatchEvent(new PopStateEvent('popstate'))
    })

    expect(mockPublished).toEqual([{ url: 'sample-app', isFirst: false }])
    act(() => currentMfe$.next(mfe))
    expect(mockPublished).toEqual([{ url: 'sample-app', isFirst: false }])
  })
})

describe('routing while an app base is unresolved', () => {
  setupUnresolvedBaseScenarios()
  it('given a traversal outside the deployment, does not announce or follow it', () => {
    const currentMfe$ = mount('app')
    act(() => {
      window.history.pushState({}, '', '/outside/page')
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    act(() => currentMfe$.next(mfe))
    expect(screen.getByText(base)).toBeTruthy()
    expect(mockPublished).toEqual([])
  })
})

describe('routing while an app base is unresolved', () => {
  setupUnresolvedBaseScenarios()
  it('given a foreign traversal and a remote, announces once before or after the app resolves', () => {
    const currentMfe$ = mount('app')
    mount('remote')
    act(() => {
      window.history.pushState({}, '', '/app/other-app/page')
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    expect(mockPublished).toEqual([{ url: 'other-app/page', isFirst: false }])
    act(() => currentMfe$.next(mfe))
    expect(screen.getByText(base)).toBeTruthy()
    expect(mockPublished).toEqual([{ url: 'other-app/page', isFirst: false }])
  })
})

describe('routing while an app base is unresolved', () => {
  setupUnresolvedBaseScenarios()
  it('given an early in-scope browser traversal, when the base resolves, then the app follows it', () => {
    const currentMfe$ = mount('app')
    act(() => {
      window.history.pushState({}, '', `${base}/page`)
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    act(() => currentMfe$.next(mfe))
    expect(screen.getByText(`${base}/page`)).toBeTruthy()
    expect(mockPublished).toEqual([{ url: 'sample-app/page', isFirst: false }])
  })
})

describe('routing while an app base is unresolved', () => {
  setupUnresolvedBaseScenarios()
  it('given a remote and unresolved app, announces an accepted traversal only once', () => {
    const currentMfe$ = mount('app')
    mount('remote')
    act(() => {
      window.history.pushState({}, '', `${base}/page`)
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    expect(mockPublished).toEqual([{ url: 'sample-app/page', isFirst: false }])

    act(() => currentMfe$.next(mfe))

    expect(screen.getAllByText(`${base}/page`)).toHaveLength(2)
    expect(mockPublished).toEqual([{ url: 'sample-app/page', isFirst: false }])
  })
})

describe('routing while an app base is unresolved', () => {
  setupUnresolvedBaseScenarios()
  it('given two unresolved apps, announces the accepted traversal only once', () => {
    const first = mount('app')
    const second = mount('app')
    act(() => {
      window.history.pushState({}, '', `${base}/page`)
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    expect(mockPublished).toEqual([{ url: 'sample-app/page', isFirst: false }])

    act(() => {
      first.next(mfe)
      second.next(mfe)
    })

    expect(screen.getAllByText(`${base}/page`)).toHaveLength(2)
    expect(mockPublished).toEqual([{ url: 'sample-app/page', isFirst: false }])
  })
})

describe('routing while an app base is unresolved', () => {
  setupUnresolvedBaseScenarios()
  it('given a pending shell notification overtaken by a browser traversal, then the traversal is published', () => {
    const currentMfe$ = mount('app')
    act(() => {
      window.history.pushState({}, '', `${base}/first`)
      mockListeners.forEach((listener) => listener({ url: 'sample-app/first', isFirst: false }))
      window.history.pushState({}, '', `${base}/page`)
      window.dispatchEvent(new PopStateEvent('popstate'))
      jest.advanceTimersByTime(0)
    })
    act(() => currentMfe$.next(mfe))
    expect(screen.getByText(`${base}/page`)).toBeTruthy()
    expect(mockPublished).toEqual([{ url: 'sample-app/page', isFirst: false }])
  })
})

describe('routing while an app base is unresolved', () => {
  setupUnresolvedBaseScenarios()
  it('given an early in-scope URL followed outside the deployment, when the base resolves, then it keeps its page', () => {
    const currentMfe$ = mount('app')
    follow(`${base}/page`)
    follow('/outside/page')
    act(() => currentMfe$.next(mfe))
    expect(screen.getByText(base)).toBeTruthy()
  })
})

describe('routing while an app base is unresolved', () => {
  setupUnresolvedBaseScenarios()
  it('given a remote component, when the shell changes URL without resolving an app base, then it follows', () => {
    mount('remote')
    follow('/app/other-app/page')
    expect(screen.getByText('/app/other-app/page')).toBeTruthy()
  })
})
