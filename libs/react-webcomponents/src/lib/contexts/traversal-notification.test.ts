// react-router reads TextEncoder at load time, and jsdom does not provide it.
import { TextDecoder, TextEncoder } from 'node:util'
Object.assign(globalThis, { TextDecoder, TextEncoder })

import { updateRestoredTraversalState, notifyTraversalListeners } from './traversal-notification'
import type { ShellRequestState } from './shell-request-state'

const restored = { url: '/app/list', state: { idx: 1 } }

function options(overrides: Partial<Parameters<typeof updateRestoredTraversalState>[0]> = {}) {
  return {
    phase: 'end' as const,
    reason: 'restored' as const,
    restoredFrom: restored,
    observedEntry: { current: { url: '/app/edit', state: null } },
    appliedEntry: { current: { url: '/app/edit', state: null } },
    latestRequest: { current: 3 },
    shellState: { appRequest: { url: '/app/edit', state: null, requestId: 3 } } as ShellRequestState,
    ...overrides,
  }
}

describe('updateRestoredTraversalState', () => {
  beforeEach(() => {
    window.history.replaceState({ idx: 1 }, '', '/app/list')
  })

  it('given a restored entry that is not applied yet, marks the app request as pending', () => {
    const state: ShellRequestState = { appRequest: { url: '/app/edit', state: null, requestId: 3 } }

    updateRestoredTraversalState(options({ shellState: state }))

    expect(state.pending).toBe('/app/list')
    expect(state.unapplied).toBe(true)
    expect(state.appRequest).toEqual({ url: '/app/list', state: { idx: 1 }, requestId: 3 })
  })

  it('given a restored entry that the app already applied, keeps the applied entry in sync without marking it pending', () => {
    const opts = options({ appliedEntry: { current: { ...restored } } })
    const shellState = opts.shellState as ShellRequestState

    updateRestoredTraversalState(opts)

    expect(opts.appliedEntry.current).toEqual({ url: '/app/list', state: { idx: 1 } })
    expect(shellState.pending).toBeUndefined()
    expect(shellState.unapplied).toBeUndefined()
  })

  it('given a traversal that did not restore an entry, leaves the observed state untouched', () => {
    const opts = options({ reason: 'changed' })

    updateRestoredTraversalState(opts)

    expect(opts.observedEntry.current).toEqual({ url: '/app/edit', state: null })
    expect(opts.shellState.pending).toBeUndefined()
  })
})

describe('notifyTraversalListeners', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/app/list?x=1')
  })

  it('given a failing listener, passes the browser location to the remaining listeners', () => {
    const later = jest.fn()
    notifyTraversalListeners('start', [
      {
        listener: () => {
          throw new Error('boom')
        },
      },
      { listener: later },
    ])

    expect(later).toHaveBeenCalledWith('start', expect.objectContaining({ pathname: '/app/list', search: '?x=1' }))
  })
})
