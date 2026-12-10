// Internal to this lib: not exported from index.ts.
import { createContext } from 'react'
import type { MfeInfo } from '@onecx/integration-interface'

/**
 * The first `currentMfe` value a `SyncedRouterProvider` resolved before it rendered its children, so hooks such as
 * `useAppHref` can return the app's href on their first render instead of after an effect.
 * `undefined` when the provider did not wait for `currentMfe` (no app state, or not an App entrypoint).
 * @internal
 */
export const ResolvedMfeContext = createContext<MfeInfo | undefined>(undefined)
