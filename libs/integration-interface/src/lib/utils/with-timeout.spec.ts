import { AiProviderError } from '../errors/ai-provider-error'
import { withTimeout } from './with-timeout'

describe('withTimeout', () => {
  beforeEach(() => {
    jest.useFakeTimers()
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('should resolve with the value of the promise when it settles before the timeout', async () => {
    await expect(withTimeout(Promise.resolve('done'), 1000, 'too slow')).resolves.toBe('done')
  })

  it('should propagate the rejection of the promise when it fails before the timeout', async () => {
    const failure = new Error('boom')

    await expect(withTimeout(Promise.reject(failure), 1000, 'too slow')).rejects.toBe(failure)
  })

  it('should reject with a TIMEOUT AiProviderError carrying the message when the promise does not settle in time', async () => {
    const result = withTimeout(new Promise<string>(() => undefined), 1000, 'too slow')
    const assertion = expect(result).rejects.toMatchObject({ code: 'TIMEOUT', message: 'too slow', retryable: false })

    await jest.advanceTimersByTimeAsync(1000)

    await assertion
    await expect(result).rejects.toBeInstanceOf(AiProviderError)
  })

  it('should clear the timer once the promise has settled', async () => {
    await withTimeout(Promise.resolve('done'), 1000, 'too slow')

    expect(jest.getTimerCount()).toBe(0)
  })
})
