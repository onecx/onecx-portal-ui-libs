import { act, renderHook } from '@testing-library/react'
import { EMPTY, type Observable, of, Subject } from 'rxjs'
import { useAppHref } from './useAppHref'

const { appState, configuration } = vi.hoisted(() => ({
  appState: { currentMfe$: undefined as unknown, currentWorkspace$: undefined as unknown },
  configuration: { config: {} as { APP_BASE_HREF?: string } | undefined },
}))

vi.mock('@onecx/react-integration-interface', () => ({
  useAppState: () => appState,
  useConfiguration: () => configuration,
}))

function provide(mfe$: Observable<{ baseHref: string }>, name: string) {
  appState.currentMfe$ = mfe$
  appState.currentWorkspace$ = of({ baseUrl: name })
  configuration.config = { APP_BASE_HREF: `/${name}/` }
}

async function renderAppHref() {
  return await act(async () => renderHook(() => useAppHref()))
}

const NEW_VALUES = { baseUrl: 'new', appBaseHref: '/new', href: '/new/new-mfe' }

describe('useAppHref lookups', () => {
  it('given immediate lookups, when the hook renders, then it returns the normalized values', async () => {
    provide(of({ baseHref: 'new-mfe' }), 'new')

    const { result } = await renderAppHref()

    expect(result.current).toEqual(NEW_VALUES)
  })

  it('given an MFE without base href, when the hook renders, then the href is the app base href', async () => {
    provide(of({ baseHref: '' }), 'new')

    const { result } = await renderAppHref()

    expect(result.current.href).toBe('/new')
  })
})

describe('useAppHref obsolete lookups', () => {
  it('given a pending outdated lookup, when it finishes after the newer one, then the newer values stay', async () => {
    const outdated$ = new Subject<{ baseHref: string }>()
    provide(outdated$, 'old')
    const { result, rerender } = await renderAppHref()
    provide(of({ baseHref: 'new-mfe' }), 'new')
    await act(async () => rerender())

    await act(async () => outdated$.next({ baseHref: 'old-mfe' }))

    expect(result.current).toEqual(NEW_VALUES)
  })

  it('given an unmounted component, when the pending lookup finishes, then the values are not changed', async () => {
    const pending$ = new Subject<{ baseHref: string }>()
    provide(pending$, 'old')
    const { result, unmount } = await renderAppHref()
    const valuesBeforeUnmount = result.current
    unmount()

    await act(async () => pending$.next({ baseHref: 'old-mfe' }))

    expect(result.current).toEqual(valuesBeforeUnmount)
  })
})

describe('useAppHref changed lookups', () => {
  it('given loaded values, when a later lookup completes without a value, then the previous values stay', async () => {
    provide(of({ baseHref: 'new-mfe' }), 'new')
    const { result, rerender } = await renderAppHref()
    provide(EMPTY, 'other')

    await act(async () => rerender())

    expect(result.current).toEqual(NEW_VALUES)
  })

  it('given loaded values, when the configuration is gone, then the app base href is empty', async () => {
    provide(of({ baseHref: 'new-mfe' }), 'new')
    const { result, rerender } = await renderAppHref()
    configuration.config = undefined

    await act(async () => rerender())

    expect(result.current.appBaseHref).toBe('')
  })

  it('given loaded values, when the app state and configuration provide nothing, then the values are empty', async () => {
    provide(of({ baseHref: 'new-mfe' }), 'new')
    const { result, rerender } = await renderAppHref()
    appState.currentMfe$ = undefined
    appState.currentWorkspace$ = undefined
    configuration.config = {}

    await act(async () => rerender())

    expect(result.current).toEqual({ baseUrl: '', appBaseHref: '', href: '' })
  })
})
