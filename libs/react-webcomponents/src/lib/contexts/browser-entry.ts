/** A snapshot of the browser URL and its current history state identity. */
export interface BrowserEntry {
  url: string
  state: unknown
}

/** Reads the current browser history entry without modifying it. */
export function readBrowserEntry(): BrowserEntry {
  const { pathname, search, hash } = window.location
  return { url: `${pathname}${search}${hash}`, state: window.history.state }
}

/** Compares observable history entry identity without mutating its state. */
export function sameBrowserEntry(first: BrowserEntry, second: BrowserEntry): boolean {
  return first.url === second.url && Object.is(first.state, second.state)
}
