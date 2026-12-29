import { createPath, type Location, type To } from 'react-router'

/** Joins the path, search and hash of a location into a URL. */
export const toUrl = ({ pathname, search, hash }: { pathname: string; search: string; hash: string }) =>
  `${pathname}${search}${hash}`

type HistoryEntry = { usr?: unknown; key?: unknown; idx?: unknown }

/** Reads the current history state if it is an object. */
export const readHistoryEntry = (): HistoryEntry | null => {
  const state: unknown = window.history.state
  return state && typeof state === 'object' ? (state as HistoryEntry) : null
}

/** Creates a random history entry key. */
export const createKey = () => Math.random().toString(36).slice(2, 10)

/**
 * Reads the browser location the same way React Router's browser history does (`usr` state, `key`).
 * @param fallbackKey - key for an entry that was not written by a React Router, `'default'` when omitted.
 */
export const readBrowserLocation = (fallbackKey = 'default'): Location => {
  const entry = readHistoryEntry()
  return {
    pathname: window.location.pathname,
    search: window.location.search,
    hash: window.location.hash,
    state: entry?.usr ?? null,
    key: typeof entry?.key === 'string' ? entry.key : fallbackKey,
  }
}

/** Reads the browser location with a fresh key for entries not written by a React Router. */
export const readShellLocation = () => readBrowserLocation(createKey())

/** Creates the href of a router target. */
export const createHref = (to: To) => (typeof to === 'string' ? to : createPath(to))

/** Encodes a router target relative to the current browser URL. */
export const encodeLocation = (to: To) => {
  const url = new URL(createHref(to).replace(/ $/, '%20'), window.location.href)
  return { pathname: url.pathname, search: url.search, hash: url.hash }
}
