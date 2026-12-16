import { readBrowserEntry, sameBrowserEntry, type BrowserEntry } from './browser-entry'

/** Tracks a Shell target while a newer local request is pending. */
export interface ShellRequestState {
  pending?: string
  unapplied?: boolean
  active?: BrowserEntry & { requestId: number }
  appRequest?: BrowserEntry & { requestId: number }
  writing?: boolean
  retry?: () => void
  followChanged?: () => void
}

/** Returns whether the active app request started from the current browser entry. */
export function appRequestMatchesBrowser(state: ShellRequestState): boolean {
  return !!state.appRequest && sameBrowserEntry(state.appRequest, readBrowserEntry())
}

/** Continues following a Shell target if the newer local request is denied. */
export function resumeShellAfterDenial(options: {
  result: Promise<'applied' | 'denied'>
  isCurrent: () => boolean
  state: ShellRequestState
}): void {
  void options.result.then((result) => {
    if (result === 'denied' && options.isCurrent() && options.state.pending) options.state.retry?.()
  })
}
