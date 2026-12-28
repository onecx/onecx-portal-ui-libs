import { act, screen } from '@testing-library/react'
import {
  base,
  mfe,
  mockPublication,
  mockPublished,
  mount,
  resetScopingFixture,
} from '../../../test-support/synced-location-scoping.fixture'

function setupPublicationFailureScenarios() {
  beforeEach(resetScopingFixture)
  afterEach(() => jest.useRealTimers())
}

describe('deferred browser traversal publication failures', () => {
  setupPublicationFailureScenarios()
  it('given publication throws before app resolution, exposes the failure without claiming successful delivery', async () => {
    const currentMfe$ = mount('app')
    mockPublication.mode = 'throw'
    await act(async () => {
      window.history.pushState({}, '', `${base}/page`)
      window.dispatchEvent(new PopStateEvent('popstate'))
      currentMfe$.next(mfe)
    })

    expect(screen.getByText(`${base}/page`)).toBeTruthy()
    expect(screen.getByTestId('publication-failure').getAttribute('data-phase')).toBe('asynchronous')
    expect(screen.getByTestId('publication-failure').getAttribute('data-delivery')).toBe('unknown')
    expect(screen.getByTestId('publication-failure').textContent).toContain('transport failed')
    expect(mockPublished).toEqual([])
    expect(mockPublication.attempts).toBe(1)
    act(() => currentMfe$.next(mfe))
    expect(mockPublication.attempts).toBe(1)
  })
})

describe('deferred browser traversal publication failures', () => {
  setupPublicationFailureScenarios()
  it('given publication rejects before app resolution, exposes uncertain delivery without retrying', async () => {
    const currentMfe$ = mount('app')
    const second = mount('app')
    mockPublication.mode = 'reject'
    await act(async () => {
      window.history.pushState({}, '', `${base}/page`)
      window.dispatchEvent(new PopStateEvent('popstate'))
      currentMfe$.next(mfe)
    })

    expect(screen.getByText(`${base}/page`)).toBeTruthy()
    expect(screen.getByTestId('publication-failure').getAttribute('data-delivery')).toBe('unknown')
    expect(screen.getByTestId('publication-failure').getAttribute('data-phase')).toBe('asynchronous')
    expect(screen.getByTestId('publication-failure').textContent).toContain('delivery uncertain')
    expect(mockPublished).toEqual([{ url: 'sample-app/page', isFirst: false }])
    expect(mockPublication.attempts).toBe(1)
    act(() => currentMfe$.next(mfe))
    expect(mockPublication.attempts).toBe(1)
    mockPublication.mode = 'success'
    act(() => second.next(mfe))
    expect(mockPublication.attempts).toBe(1)
  })
})

describe('deferred browser traversal publication failures', () => {
  setupPublicationFailureScenarios()
  it('given an unresolved publisher throws, does not hand off an uncertain delivery', () => {
    const first = mount('app')
    const second = mount('app')
    mockPublication.mode = 'throw-after-send'
    act(() => {
      window.history.pushState({}, '', `${base}/page`)
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    act(() => first.next(mfe))
    mockPublication.mode = 'success'
    act(() => second.next(mfe))
    expect(mockPublication.attempts).toBe(1)
    expect(mockPublished).toEqual([{ url: 'sample-app/page', isFirst: false }])
  })
})
