import { useEffect, useRef, useState } from 'react'

interface Destroyable {
  destroy(): void
}

/**
 * Returns the external topic, or creates a topic instance when no external value is provided.
 * The returned topic follows later changes of `valueTopic`.
 * Destroys an internal instance when it is replaced by an external one and on unmount.
 * External instances are never destroyed.
 *
 * An external topic must be referentially stable: a new instance on each render
 * throws "Too many re-renders". Keep it in state, a ref or a module constant.
 *
 * Destruction is deferred with `setTimeout(0)` to survive React StrictMode double-mounting:
 * if the component re-mounts before the timeout fires, `activeTopicRef` cancels the destruction.
 *
 * @param valueTopic - optional external topic instance, referentially stable across renders.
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
