import { act, renderHook } from '@testing-library/react'
import { NavigationActivity } from './navigation-activity'
import { useNavigationLifetime } from './use-navigation-lifetime'

const mockLoggerError = jest.fn()
jest.mock('../utils/logger.utils', () => ({
  createLogger: () => ({ debug: jest.fn(), warn: jest.fn(), error: (...args: unknown[]) => mockLoggerError(...args) }),
}))

describe('useNavigationLifetime', () => {
  it('given the held cleanup throws on unmount, still denies the current navigation and logs the failure', async () => {
    const activity = new NavigationActivity()
    const pending = activity.start()
    const failure = new Error('hold failed')
    const hold = { current: jest.fn(() => { throw failure }) }

    const { unmount } = renderHook(() => useNavigationLifetime({ current: 0 }, hold, activity))
    unmount()
    await act(async () => undefined)

    await expect(pending.result).resolves.toBe('denied')
    expect(mockLoggerError).toHaveBeenCalledWith('Could not finish router cleanup:', failure)
  })
})
