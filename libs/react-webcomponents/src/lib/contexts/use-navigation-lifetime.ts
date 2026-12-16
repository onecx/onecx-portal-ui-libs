import { useLayoutEffect, useRef, type MutableRefObject } from 'react'
import { createLogger } from '../utils/logger.utils'
import type { NavigationActivity } from './navigation-activity'

const logger = createLogger('RouterSync')

export function useNavigationLifetime(
  latest: MutableRefObject<number>,
  hold: MutableRefObject<(() => void) | undefined>,
  activity: NavigationActivity
): MutableRefObject<boolean> {
  const active = useRef(true)
  useLayoutEffect(() => {
    active.current = true
    return () => {
      active.current = false
      // Strict Mode replays layout effects before this microtask runs.
      void Promise.resolve()
        .then(() => {
          if (active.current) return
          latest.current += 1
          try {
            hold.current?.()
          } finally {
            activity.finishCurrent('denied')
          }
        })
        .catch((error: unknown) => logger.error('Could not finish router cleanup:', error))
    }
  }, [latest, hold, activity])
  return active
}
