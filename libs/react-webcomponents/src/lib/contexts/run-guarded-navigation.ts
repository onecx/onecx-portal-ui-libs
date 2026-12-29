import type { MutableRefObject } from 'react'
export function replaceNavigationHold(
  current: MutableRefObject<(() => void) | undefined>,
  release: () => void
): () => void {
  current.current?.()
  current.current = release
  return () => {
    if (current.current === release) current.current = undefined
    release()
  }
}
