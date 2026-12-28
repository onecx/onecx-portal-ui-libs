import { useContext, useEffect, useState } from 'react'
import { firstValueFrom } from 'rxjs'
import { map } from 'rxjs/operators'
import { useAppState, useConfiguration } from '@onecx/react-integration-interface'
import { normalizeHref, removeTrailingSlash } from '../utils/href.utils'
import { ResolvedMfeContext } from '../contexts/resolvedMfeContext'

/**
 * Hook to access baseUrl, appBaseHref and href.
 * Must be used within Configuration and AppState Contexts.
 * Inside a `SyncedRouterProvider` that already resolved `currentMfe` (an App), `href` is resolved on the first render.
 *
 * @returns Object with baseUrl, appBaseHref and normalized href.
 */
export const useAppHref = () => {
  const { currentMfe$, currentWorkspace$ } = useAppState()
  const { config } = useConfiguration()
  const resolvedMfe = useContext(ResolvedMfeContext)
  // Start from the currentMfe the enclosing App router already waited for, so the first render does not see an
  // empty href. The effect below still reads the topics and keeps the result up to date.
  const [hrefs, setHrefs] = useState(() => ({
    baseUrl: '',
    appBaseHref: resolvedMfe ? (config?.APP_BASE_HREF ?? '') : '',
    baseHref: resolvedMfe?.baseHref || '',
  }))

  useEffect(() => {
    const fetchBaseHref = async () => {
      const baseHref: string = currentMfe$
        ? await firstValueFrom(currentMfe$.pipe(map((data: { baseHref?: string }) => data.baseHref || '')))
        : ''
      const baseUrl: string = currentWorkspace$
        ? await firstValueFrom(currentWorkspace$.pipe(map((data: { baseUrl?: string }) => data.baseUrl || '')))
        : ''
      const appBaseHref = config?.APP_BASE_HREF ?? ''

      setHrefs({ baseUrl, appBaseHref, baseHref })
    }

    fetchBaseHref()
  }, [currentMfe$, currentWorkspace$, config])

  const href = normalizeHref(hrefs.appBaseHref, hrefs.baseHref)

  return {
    baseUrl: hrefs.baseUrl,
    appBaseHref: removeTrailingSlash(hrefs.appBaseHref),
    href,
  }
}
