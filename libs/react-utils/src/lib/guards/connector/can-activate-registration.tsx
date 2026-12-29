import { useSyncedNavigation } from '@onecx/react-webcomponents'
import type { SyncedCanActivateGuard } from './guards-registry'
import { useCanActivate } from './use-synced-guards'
import { resolveCanActivatePaths, type CanActivatePath } from './can-activate-registration.model'

/** Props for a mounted activation guard registration. */
export interface CanActivateRegistrationProps {
  /** Absolute path pattern(s), optionally derived from the app base path. */
  path: CanActivatePath
  /** Guard run when a target location matches one of the path patterns. */
  guard: SyncedCanActivateGuard
}

/**
 * Registers a destination activation guard while this component is mounted.
 *
 * Keep this component outside any Suspense boundary that can hide it while its guard must remain active. For
 * registrations that must exist before descendants commit, use `canActivateGuards` in `withApp` / `withRemote`
 * options instead. It participates in own navigations and non-committing checks requested by other apps.
 *
 * Must be rendered below a `GuardsConnector`, which `withApp` / `withRemote` provide.
 * @param props - path patterns and guard to register.
 */
export function CanActivateRegistration({ path, guard }: Readonly<CanActivateRegistrationProps>): null {
  const { appBasePath } = useSyncedNavigation()
  useCanActivate(resolveCanActivatePaths(path, appBasePath), guard)
  return null
}
