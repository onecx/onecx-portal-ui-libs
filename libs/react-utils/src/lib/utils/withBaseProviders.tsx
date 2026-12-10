import type { ComponentType } from 'react'
import { AppStateProvider, ConfigurationProvider, UserProvider } from '@onecx/react-integration-interface'
import { SyncedRouterProvider, type SyncedRouterEntrypoint } from '@onecx/react-webcomponents'
import '../styling/primeReact/dynamicScoping/index'
import { GuardsConnector } from '../guards/connector/guards-connector'
import { TranslationBridge } from './translationBridge'

/** Options for `withBaseProviders`. */
export interface BaseProvidersOptions {
  /** What the component is mounted for; passed to `SyncedRouterProvider` and used by the guard connector. */
  entrypoint?: SyncedRouterEntrypoint
}

/**
 * Wraps a component with the base providers used by apps and remote components, including the synced router
 * and the `GuardsConnector` that connects `useCanActivate` / `useCanDeactivate` to the cross-app guard protocol.
 *
 * @param RemoteComponent - Component to wrap.
 * @param options - Optional settings, e.g. the router entrypoint (`withApp` passes `'app'`, `withRemote` `'remote'`).
 * @returns Wrapped component with base providers.
 */
export function withBaseProviders<P extends object>(
  RemoteComponent: ComponentType<P>,
  options: BaseProvidersOptions = {}
): ComponentType<P> {
  const { entrypoint } = options
  return (props: P) => (
    <AppStateProvider>
      <ConfigurationProvider>
        <SyncedRouterProvider entrypoint={entrypoint}>
          {/* Directly inside the router: it needs useSyncedNavigation() and must enclose every guard. */}
          <GuardsConnector>
            <UserProvider>
              <TranslationBridge />
              <RemoteComponent {...props} />
            </UserProvider>
          </GuardsConnector>
        </SyncedRouterProvider>
      </ConfigurationProvider>
    </AppStateProvider>
  )
}
