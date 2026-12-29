import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react'
import { NavigationType, type Location } from 'react-router'
import type { CurrentMfeTopic, MfeInfo } from '@onecx/integration-interface'
import { getLocation } from '@onecx/accelerator'
import { removeTrailingSlash } from '../utils/href.utils'
import { createLogger } from '../utils/logger.utils'

interface PendingLocation {
  source: 'browser' | 'shell'
  location: Location
}
type ApplyLocation = (
  source: 'browser' | 'browser-silent' | 'shell',
  action: NavigationType,
  location: Location
) => void
interface ResolutionOptions {
  currentMfe$: CurrentMfeTopic | undefined
  appBasePathRef: MutableRefObject<string | undefined>
  pendingRef: MutableRefObject<PendingLocation | undefined>
  knownUrlRef: MutableRefObject<string>
  applyLocation: ApplyLocation
}

const toUrl = ({ pathname, search, hash }: Location) => `${pathname}${search}${hash}`

export const isInsideAppBase = (pathname: string, appBasePath: string | undefined) =>
  appBasePath === undefined || pathname === appBasePath || pathname.startsWith(`${appBasePath}/`)

const deploymentPrefix = () => {
  const deploymentPath = getLocation().deploymentPath
  return deploymentPath.endsWith('/') ? deploymentPath : `${deploymentPath}/`
}

// Linear scan instead of /[/$]+$/, which backtracks quadratically on long runs of '/' or '$'.
const trimTrailingSlashesAndDollars = (value: string) => {
  let end = value.length
  while (end > 0 && (value[end - 1] === '/' || value[end - 1] === '$')) end--
  return value.slice(0, end)
}

const toAppBasePath = (baseHref: string) => {
  const path = trimTrailingSlashesAndDollars(`/${baseHref}`.replace(/\/{2,}/g, '/'))
  const prefix = deploymentPrefix()
  return `${path}/`.startsWith(prefix) ? path : removeTrailingSlash(`${prefix}${path.slice(1)}`)
}

const applyPendingLocation = (basePath: string, options: ResolutionOptions) => {
  const { pendingRef, knownUrlRef, applyLocation } = options
  const pending = pendingRef.current
  pendingRef.current = undefined
  if (
    pending &&
    isInsideAppBase(pending.location.pathname, basePath) &&
    (pending.source === 'browser' ||
      (toUrl(pending.location) !== knownUrlRef.current && pending.location.pathname.startsWith(deploymentPrefix())))
  ) {
    knownUrlRef.current = toUrl(pending.location)
    const source = pending.source === 'browser' ? 'browser-silent' : pending.source
    applyLocation(source, NavigationType.Pop, pending.location)
  }
}

const useAppResolution = (options: ResolutionOptions) => {
  const [resolvedApp, setResolvedApp] = useState<{ mfe: MfeInfo; basePath: string }>()
  const { currentMfe$, appBasePathRef, pendingRef, knownUrlRef, applyLocation } = options
  useEffect(() => {
    if (!currentMfe$) return
    const warning = setTimeout(() => {
      createLogger('RouterSync').warn('currentMfe is still unknown after 5000 ms, the app is not rendered yet')
    }, 5000)
    const subscription = currentMfe$.subscribe((mfe) => {
      clearTimeout(warning)
      const basePath = toAppBasePath(mfe.baseHref)
      appBasePathRef.current = basePath
      applyPendingLocation(basePath, { currentMfe$, appBasePathRef, pendingRef, knownUrlRef, applyLocation })
      setResolvedApp({ mfe, basePath })
    })
    return () => {
      clearTimeout(warning)
      subscription.unsubscribe()
    }
  }, [currentMfe$, appBasePathRef, pendingRef, knownUrlRef, applyLocation])
  return resolvedApp
}

export const useResolvedApp = (
  currentMfe$: CurrentMfeTopic | undefined,
  options: { knownUrlRef: MutableRefObject<string>; applyLocation: ApplyLocation }
) => {
  const appBasePathRef = useRef<string | undefined>(undefined)
  const pendingRef = useRef<PendingLocation | undefined>(undefined)
  const resolvedApp = useAppResolution({ currentMfe$, appBasePathRef, pendingRef, ...options })
  const deferLocation = useCallback(
    (source: PendingLocation['source'], location: Location) => {
      if (!currentMfe$ || appBasePathRef.current !== undefined) return false
      if (source === 'shell' && pendingRef.current && toUrl(location) === toUrl(pendingRef.current.location))
        return true
      pendingRef.current = { source, location }
      return true
    },
    [currentMfe$]
  )
  return { currentMfe: resolvedApp?.mfe, appBasePath: resolvedApp?.basePath, appBasePathRef, deferLocation }
}
