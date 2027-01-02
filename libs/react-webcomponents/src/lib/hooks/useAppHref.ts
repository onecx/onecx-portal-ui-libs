import { useEffect, useState } from 'react'
import { firstValueFrom, type Observable } from 'rxjs'
import { map } from 'rxjs/operators'
import { useAppState, useConfiguration } from '@onecx/react-integration-interface'
import { normalizeHref, removeTrailingSlash } from '../utils/href.utils'
import { createLogger } from '../utils/logger.utils'

const logger = createLogger('useAppHref')

const readValue = async <T>(source$: Observable<T> | undefined, pick: (data: T) => string | undefined) =>
  source$ ? await firstValueFrom(source$.pipe(map((data) => pick(data) || ''))) : ''

const useHrefs = () => {
  const { currentMfe$, currentWorkspace$ } = useAppState()
  const { config } = useConfiguration()
  const [hrefs, setHrefs] = useState({
    baseUrl: '',
    appBaseHref: '',
    baseHref: '',
  })

  useEffect(() => {
    let cancelled = false
    const fetchHrefs = async () => {
      const baseHref = await readValue(currentMfe$, (data: { baseHref?: string }) => data.baseHref)
      const baseUrl = await readValue(currentWorkspace$, (data: { baseUrl?: string }) => data.baseUrl)
      if (!cancelled) {
        setHrefs({ baseUrl, appBaseHref: config?.APP_BASE_HREF ?? '', baseHref })
      }
    }

    fetchHrefs().catch((error) => logger.error('Failed to read the app href:', error))

    return () => {
      cancelled = true
    }
  }, [currentMfe$, currentWorkspace$, config])

  return hrefs
}

/**
 * Hook to access baseUrl, appBaseHref and href.
 * Must be used within Configuration and AppState Contexts.
 *
 * @returns Object with baseUrl, appBaseHref and normalized href.
 */
export const useAppHref = () => {
  const hrefs = useHrefs()

  const href = normalizeHref(hrefs.appBaseHref, hrefs.baseHref)

  return {
    baseUrl: hrefs.baseUrl,
    appBaseHref: removeTrailingSlash(hrefs.appBaseHref),
    href,
  }
}
