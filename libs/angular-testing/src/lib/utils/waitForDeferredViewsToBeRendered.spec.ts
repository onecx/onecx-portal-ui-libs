import { waitForDeferredViewsToBeRendered } from './waitForDeferredViewsToBeRendered'

describe('waitForDeferredViewsToBeRendered', () => {
  it('waits for the harness to settle before resolving', async () => {
    jest.useFakeTimers()
    try {
      const harness = {
        forceStabilize: jest.fn().mockResolvedValue(undefined),
        waitForTasksOutsideAngular: jest.fn().mockResolvedValue(undefined),
      }
      let resolved = false
      const wait = waitForDeferredViewsToBeRendered(harness as any).then(() => {
        resolved = true
      })

      // let the initial microtasks flush; the forceStabilize timeout must not have fired yet
      await Promise.resolve()
      await Promise.resolve()
      expect(harness.waitForTasksOutsideAngular).toHaveBeenCalledTimes(1)
      expect(harness.forceStabilize).not.toHaveBeenCalled()

      jest.advanceTimersByTime(2_000)
      // let the timeout callbacks and their promise continuations run
      await Promise.resolve()
      await Promise.resolve()
      await Promise.resolve()
      await Promise.resolve()

      expect(harness.forceStabilize).toHaveBeenCalledTimes(1)

      await wait
      expect(resolved).toBe(true)
    } finally {
      jest.useRealTimers()
    }
  })
})
