import { createPath, NavigationType, type To } from 'react-router'
import { REDIRECT_TRAIL_KEY } from './redirect-trail'

/** Details of an app navigation to write into browser history. */
export interface NavigationWrite {
  action: NavigationType.Push | NavigationType.Replace
  to: To
  usr: unknown
  trail?: string[]
}

interface WriterOptions {
  readEntry: () => { idx?: unknown } | null
  createKey: () => string
  createHref: (to: To) => string
  encode: (to: To) => { pathname: string; search: string; hash: string }
  onWrite: (action: NavigationWrite['action']) => void
  onDocumentNavigation: () => void
}

/** Creates history writes that retain redirect ancestry for other synced routers. */
export function createNavigationWriter(options: WriterOptions): (write: NavigationWrite) => boolean {
  return ({ action, to, usr, trail }) => {
    const current = options.readEntry()
    const index = typeof current?.idx === 'number' ? current.idx : 0
    const entry = {
      usr: usr ?? null,
      key: options.createKey(),
      idx: action === NavigationType.Push ? index + 1 : index,
      ...(trail?.length ? { [REDIRECT_TRAIL_KEY]: { target: createPath(options.encode(to)), ancestors: trail } } : {}),
    }
    const href = options.createHref(to)
    try {
      if (action === NavigationType.Push) window.history.pushState(entry, '', href)
      else window.history.replaceState(entry, '', href)
    } catch (error) {
      if (error instanceof DOMException && error.name === 'DataCloneError') throw error
      window.location[action === NavigationType.Push ? 'assign' : 'replace'](href)
      options.onDocumentNavigation()
      return true
    }
    options.onWrite(action)
    return true
  }
}
