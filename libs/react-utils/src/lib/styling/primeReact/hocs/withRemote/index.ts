import type { ComponentType } from 'react'
import { withBaseProviders } from '../../../../utils/withBaseProviders'
import { withRemotesPrimereactStylesIsolation } from '../withRemotesPrimereactStylesIsolation'
import { composeProviders } from '../../../../utils/composeProviders'
import { withRemoteStyles } from '../withRemoteStyles'
import { withAppGlobals } from '../../../../utils/withAppGlobals'
import type { AppGlobals } from '../../../../utils/types/appGlobals'
import type { BaseProvidersOptions } from '../../../../utils/withBaseProviders'

/**
 * Wraps a remote component with base providers and remote style isolation.
 *
 * @param Component - Remote component to wrap.
 * @param appGlobals - App globals required for scoping.
 * @param options - Optional base-provider configuration, including pre-registered activation guards.
 * @returns Wrapped component with providers applied.
 */
export const withRemote = (Component: ComponentType, appGlobals: AppGlobals, options: BaseProvidersOptions = {}) =>
  composeProviders(
    (Component: ComponentType) => withAppGlobals(Component, appGlobals),
    withRemoteStyles,
    withRemotesPrimereactStylesIsolation,
    (Component: ComponentType) => withBaseProviders(Component, { ...options, entrypoint: 'remote' })
  )(Component)
