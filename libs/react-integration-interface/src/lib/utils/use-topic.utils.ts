import { useEffect, useRef, useState } from 'react'

interface Destroyable {
  destroy(): void
}

/**
 * Lazily creates a topic instance only when no external value is provided.
 * Destroys internal instances on unmount.
 *
 * Uses `useState` (lazy init) + `setTimeout(0)` to survive React StrictMode double-mounting:
 * on cleanup, destruction is deferred to the next tick. If the component re-mounts
 * before the timeout fires (StrictMode), `activeTopicRef` cancels the destruction.
 *
 * @param valueTopic - optional external topic instance.
 * @param TopicClass - topic class constructor.
 * @returns the resolved topic instance.
 */
export function useTopic<T extends Destroyable>(valueTopic: T | undefined, TopicClass: new () => T): T {
  const [resolved, setResolved] = useState(() => ({ valueTopic, topic: valueTopic ?? new TopicClass() }))
  if (resolved.valueTopic !== valueTopic) setResolved({ valueTopic, topic: valueTopic ?? new TopicClass() })
  const activeTopicRef = useRef<T | undefined>(undefined)
  const { topic } = resolved
  const isInternal = resolved.valueTopic === undefined
  useEffect(() => {
    activeTopicRef.current = topic
    return () => {
      activeTopicRef.current = undefined
      if (isInternal)
        setTimeout(() => {
          if (activeTopicRef.current !== topic) topic.destroy()
        }, 0)
    }
  }, [isInternal, topic])
  return topic
}
