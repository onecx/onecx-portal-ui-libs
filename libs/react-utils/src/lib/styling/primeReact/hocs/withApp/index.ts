import type { ComponentType } from 'react'
import { withBaseProviders } from '../../../../utils/withBaseProviders'
import { withAppPrimereactStylesIsolation } from '../withAppPrimereactStylesIsolation'
import { composeProviders } from '../../../../utils/composeProviders'
import { withAppStyles } from '../withAppStyles'
import { withAppGlobals } from '../../../../utils/withAppGlobals'
import type { AppGlobals } from '../../../../utils/types/appGlobals'
import type { BaseProvidersOptions } from '../../../../utils/withBaseProviders'

/**
 * Wraps an app component with base providers and app-level style isolation.
 *
 * @param Component - App component to wrap.
 * @param appGlobals - App globals required for scoping.
 * @param options - Optional base-provider configuration, including pre-registered activation guards.
 * @returns Wrapped component with providers applied.
 */
export const withApp = (Component: ComponentType, appGlobals: AppGlobals, options: BaseProvidersOptions = {}) =>
  composeProviders(
    (Component: ComponentType) => withAppGlobals(Component, appGlobals),
    withAppPrimereactStylesIsolation,
    withAppStyles,
    (Component: ComponentType) => withBaseProviders(Component, { ...options, entrypoint: 'app' })
  )(Component)
