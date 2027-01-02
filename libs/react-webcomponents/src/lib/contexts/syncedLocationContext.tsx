import {
  createContext,
  type FC,
  type PropsWithChildren,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { BrowserRouter, useLocation } from 'react-router'
import { CurrentLocationTopic, type CurrentLocationTopicPayload } from '@onecx/integration-interface'
import { useTopic } from '@onecx/react-integration-interface'
import { createLogger } from '../utils/logger.utils'

/**
 * React context carrying the current synced location payload.
 */
export const SyncedLocationContext = createContext<CurrentLocationTopicPayload | undefined>(undefined)

const logger = createLogger('RouterSync')

type LocationTopic = InstanceType<typeof CurrentLocationTopic>

const isOutsideBaseHref = (topicUrl: string) => {
  const baseHref = document.querySelector('base')?.getAttribute('href') ?? '/'
  const normalizedBaseHref = baseHref.endsWith('/') ? baseHref : `${baseHref}/`
  return topicUrl !== '/' && topicUrl !== '' && !topicUrl.startsWith(normalizedBaseHref)
}

/**
 * Follows the current location topic.
 * @param currentLocation$ - current location topic.
 * @param pathname - pathname of the router.
 * @returns the synced location, the URL still to be reached and the URL the topic or this app published last.
 */
const useTopicLocation = (currentLocation$: LocationTopic, pathname: string) => {
  const [currentLocation, setCurrentLocation] = useState<CurrentLocationTopicPayload>({
    url: pathname,
    isFirst: false,
  })
  const pathnameRef = useRef(pathname)
  const skipPublishUntil = useRef<string | null>(null)
  const lastPublishedUrl = useRef(pathname)

  useEffect(() => {
    pathnameRef.current = pathname
  })

  useEffect(() => {
    const locationSubscription = currentLocation$.subscribe((location) => {
      const topicUrl = location.url ?? ''
      lastPublishedUrl.current = topicUrl
      // Mark that this URL came from the topic — don't publish it back.
      // BrowserRouter will see the URL change via window.location
      // because the shell updates it, so we do NOT call navigate() here.
      if (!isOutsideBaseHref(topicUrl) && pathnameRef.current !== location.url) {
        skipPublishUntil.current = location.url ?? null
        setCurrentLocation({ url: location.url ?? pathnameRef.current, isFirst: location.isFirst })
      }
    })

    return () => locationSubscription.unsubscribe()
  }, [currentLocation$])

  return { currentLocation, skipPublishUntil, lastPublishedUrl }
}

type PublishState = Omit<ReturnType<typeof useTopicLocation>, 'currentLocation'>

// Publish internal navigation changes so the shell can update the browser URL.
// skipPublishUntil prevents echoing topic-driven navigations.
// useLayoutEffect runs synchronously after DOM mutations so there is no
// extra render between the URL change and the publish.
const usePublishNavigation = (currentLocation$: LocationTopic, pathname: string, state: PublishState) => {
  const { skipPublishUntil, lastPublishedUrl } = state

  useLayoutEffect(() => {
    if (skipPublishUntil.current !== null) {
      if (pathname === skipPublishUntil.current) {
        skipPublishUntil.current = null // reached the target, clear the guard
      }
      return
    }
    if (pathname !== lastPublishedUrl.current) {
      lastPublishedUrl.current = pathname
      currentLocation$.publish({ url: pathname, isFirst: false }).catch((err) => {
        logger.error('publish failed:', err)
      })
    }
  }, [pathname, currentLocation$, skipPublishUntil, lastPublishedUrl])
}

/**
 * Internal router sync component subscribing to current location topic.
 * @param children - nested content rendered with synced location context.
 * @returns Provider for synced location state.
 */
const RouterSync: FC<PropsWithChildren> = ({ children }) => {
  const { pathname } = useLocation()
  const currentLocation$ = useTopic(undefined, CurrentLocationTopic)
  const { currentLocation, ...publishState } = useTopicLocation(currentLocation$, pathname)
  usePublishNavigation(currentLocation$, pathname, publishState)

  return <SyncedLocationContext.Provider value={currentLocation}>{children}</SyncedLocationContext.Provider>
}

/**
 * Wraps children with BrowserRouter and synced location provider.
 * @param children - content to render inside the synced router.
 * @returns Router provider component.
 */
export const SyncedRouterProvider: FC<{ children: ReactNode }> = ({ children }) => {
  return (
    <BrowserRouter>
      <RouterSync>{children}</RouterSync>
    </BrowserRouter>
  )
}
