import type { Location } from 'react-router'
import { createLogger } from '../utils/logger.utils'

const logger = createLogger('RouterSync')

/** Notifies integrations when a Shell location starts its checks. */
export class ShellRequestListeners {
  private entries: { listener: (location: Location) => void }[] = []
  private failures: { listener: (location: Location) => void }[] = []

  readonly subscribe = (listener: (location: Location) => void): (() => void) => {
    const entry = { listener }
    this.entries = [...this.entries, entry]
    return () => {
      this.entries = this.entries.filter((item) => item !== entry)
    }
  }

  readonly notify = (location: Location): void => {
    for (const { listener } of this.entries) {
      try {
        listener(location)
      } catch (error) {
        logger.error('Shell request listener failed:', error)
      }
    }
  }

  readonly subscribeFailure = (listener: (location: Location) => void): (() => void) => {
    const entry = { listener }
    this.failures = [...this.failures, entry]
    return () => {
      this.failures = this.failures.filter((item) => item !== entry)
    }
  }

  readonly notifyFailure = (location: Location): void => {
    for (const { listener } of this.failures) {
      try {
        listener(location)
      } catch (error) {
        logger.error('Shell failure listener failed:', error)
      }
    }
  }
}
