import { renderHook, waitFor } from '@testing-library/react'
import { createElement, type ReactNode } from 'react'
import { BehaviorSubject } from 'rxjs'
import type { MfeInfo } from '@onecx/integration-interface'
import { ResolvedMfeContext } from '../contexts/resolvedMfeContext'
import { useAppHref } from './useAppHref'

let mockAppState: { currentMfe$?: BehaviorSubject<Partial<MfeInfo>>; currentWorkspace$?: BehaviorSubject<object> } = {}
let mockConfig: Record<string, string> | null = null
jest.mock('@onecx/react-integration-interface', () => ({
  useAppState: () => mockAppState,
  useConfiguration: () => ({ config: mockConfig }),
}))

const toMfe = (baseHref: string) => ({ baseHref }) as MfeInfo

describe('useAppHref', () => {
  beforeEach(() => {
    mockAppState = {
      currentMfe$: new BehaviorSubject<Partial<MfeInfo>>({ baseHref: '/sample-app/' }),
      currentWorkspace$: new BehaviorSubject<object>({ baseUrl: '/admin' }),
    }
    mockConfig = { APP_BASE_HREF: '/app/' }
  })

  it('resolves the hrefs from the topics outside an App router', async () => {
    const { result } = renderHook(() => useAppHref())

    await waitFor(() => expect(result.current.href).toBe('/app/sample-app'))
    expect(result.current).toEqual({ baseUrl: '/admin', appBaseHref: '/app', href: '/app/sample-app' })
  })

  it('returns the href on the first render inside an App router that resolved currentMfe', async () => {
    const renderedHrefs: string[] = []
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(ResolvedMfeContext.Provider, { value: toMfe('/sample-app/') }, children)

    renderHook(
      () => {
        const hrefs = useAppHref()
        renderedHrefs.push(hrefs.href)
        return hrefs
      },
      { wrapper }
    )

    expect(renderedHrefs[0]).toBe('/app/sample-app')
    await waitFor(() => expect(renderedHrefs.length).toBeGreaterThan(1))
    expect(new Set(renderedHrefs)).toEqual(new Set(['/app/sample-app']))
  })

  it('returns the empty href on the first render outside an App router', async () => {
    const renderedHrefs: string[] = []

    renderHook(() => {
      renderedHrefs.push(useAppHref().href)
    })

    expect(renderedHrefs[0]).toBe('')
    await waitFor(() => expect(renderedHrefs[renderedHrefs.length - 1]).toBe('/app/sample-app'))
  })

  it('uses empty values when topics, config, and values are missing', async () => {
    mockAppState = {}
    mockConfig = null
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(ResolvedMfeContext.Provider, { value: toMfe('') }, children)

    const { result } = renderHook(() => useAppHref(), { wrapper })

    expect(result.current).toEqual({ baseUrl: '', appBaseHref: '', href: '' })
    await waitFor(() => expect(result.current).toEqual({ baseUrl: '', appBaseHref: '', href: '' }))
  })

  it('uses empty values when the topics carry no hrefs', async () => {
    mockAppState = {
      currentMfe$: new BehaviorSubject<Partial<MfeInfo>>({}),
      currentWorkspace$: new BehaviorSubject<object>({}),
    }

    const { result } = renderHook(() => useAppHref())

    await waitFor(() => expect(result.current.appBaseHref).toBe('/app'))
    expect(result.current).toEqual({ baseUrl: '', appBaseHref: '/app', href: '/app' })
  })
})
