import type { Mock } from 'vitest'
import { CONFIG_KEY } from '@onecx/angular-integration-interface'
import { buildKeycloakService, kc, resetKeycloakMocks } from './keycloak-auth.test-helpers'
import * as loggerUtils from '../utils/logger.utils'

type ComponentLogger = ReturnType<typeof loggerUtils.createLogger>

const loggerWarnFn: Mock = vi.fn()

/**
 * Puts a logger spy and the shared keycloak fake in place. The service builds its logger in a field
 * initializer, so the spy has to be in place before the service is created.
 */
function useMockLogger(): void {
  resetKeycloakMocks()
  loggerWarnFn.mockClear()
  const mockLogger = { debug: vi.fn(), info: vi.fn(), warn: loggerWarnFn, error: vi.fn() }
  vi.spyOn(loggerUtils, 'createLogger').mockReturnValue(mockLogger as unknown as ComponentLogger)
}

/** Builds the service with proactive refresh switched on and init() already run. */
async function initializedWithProactiveRefresh(): Promise<void> {
  const service = buildKeycloakService({ [CONFIG_KEY.KEYCLOAK_ON_TOKEN_EXPIRED_ENABLED]: 'true' })
  await service.init({ some: 'config' })
}

/** Lets the micro tasks a keycloak callback started settle before the assertions run. */
async function fireAndSettle(fire: () => void): Promise<void> {
  fire()
  await new Promise((resolve) => setTimeout(resolve))
}

/**
 * Makes updateToken() settle only when releaseAll() is called, and records how many refreshes
 * were running at the same time.
 */
function makeControllableRefresh(): {
  fire: () => void
  releaseAll: () => void
  maxOverlapping: () => number
} {
  let running = 0
  let maxOverlapping = 0
  const releases: (() => void)[] = []
  kc().updateToken.mockImplementation(
    () =>
      new Promise<boolean>((resolve) => {
        running += 1
        maxOverlapping = Math.max(maxOverlapping, running)
        releases.push(() => {
          running -= 1
          resolve(true)
        })
      })
  )
  return {
    fire: () => kc().onTokenExpired?.(),
    releaseAll: () => releases.splice(0).forEach((release) => release()),
    maxOverlapping: () => maxOverlapping,
  }
}

const EXPIRY_CASES: [string, { exp: number } | undefined][] = [
  ['with', { exp: 4102444800 }],
  ['without', undefined],
]

describe('KeycloakAuthService onTokenExpired proactive refresh', () => {
  beforeEach(useMockLogger)
  afterEach(() => vi.restoreAllMocks())

  it.each(EXPIRY_CASES)('given onTokenExpired fires %s an expiry, then updateToken is called', async (_n, parsed) => {
    await initializedWithProactiveRefresh()
    kc().tokenParsed = parsed
    await fireAndSettle(() => kc().onTokenExpired?.())
    expect(kc().updateToken).toHaveBeenCalledTimes(1)
  })

  it('given updateToken fails, then onTokenExpired does not throw and logs the failure', async () => {
    const failingRefresh = new Error('refresh failed')
    await initializedWithProactiveRefresh()
    kc().updateToken.mockRejectedValue(failingRefresh)
    await fireAndSettle(() => kc().onTokenExpired?.())
    expect(loggerWarnFn).toHaveBeenCalledWith(expect.stringContaining('onTokenExpired - updateToken() failed'), {
      err: failingRefresh,
    })
  })

  it('given a proactive refresh that is still running, when another onTokenExpired fires, then the refreshes do not overlap', async () => {
    await initializedWithProactiveRefresh()
    const refresh = makeControllableRefresh()
    refresh.fire()
    await fireAndSettle(() => undefined)
    refresh.fire()
    await fireAndSettle(() => undefined)
    expect(kc().updateToken).toHaveBeenCalledTimes(1)
    refresh.releaseAll()
    await fireAndSettle(() => undefined)
    expect(refresh.maxOverlapping()).toBe(1)
    expect(kc().updateToken).toHaveBeenCalledTimes(2)
  })

  it('given proactive refresh is disabled, when onTokenExpired fires, then updateToken is not called', async () => {
    const service = buildKeycloakService()
    await service.init()
    await fireAndSettle(() => kc().onTokenExpired?.())
    expect(kc().updateToken).not.toHaveBeenCalled()
  })
})
