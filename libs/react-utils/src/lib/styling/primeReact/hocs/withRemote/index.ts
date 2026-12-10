import type { ComponentType } from 'react'
import { withBaseProviders } from '../../../../utils/withBaseProviders'
import { withRemotesPrimereactStylesIsolation } from '../withRemotesPrimereactStylesIsolation'
import { composeProviders } from '../../../../utils/composeProviders'
import { withRemoteStyles } from '../withRemoteStyles'
import { withAppGlobals } from '../../../../utils/withAppGlobals'
import type { AppGlobals } from '../../../../utils/types/appGlobals'

/**
 * Wraps a remote component with base providers and remote style isolation.
 *
 * @param Component - Remote component to wrap.
 * @param appGlobals - App globals required for scoping.
 * @returns Wrapped component with providers applied.
 */
export const withRemote = (Component: ComponentType, appGlobals: AppGlobals) =>
  composeProviders(
    (Component: ComponentType) => withAppGlobals(Component, appGlobals),
    withRemoteStyles,
    withRemotesPrimereactStylesIsolation,
    (Component: ComponentType) => withBaseProviders(Component, { entrypoint: 'remote' })
  )(Component)
