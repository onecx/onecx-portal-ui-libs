import { provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { FakeTopic } from '@onecx/accelerator'
import { Config } from '@onecx/integration-interface'
import { APP_CONFIG } from '../api/injection-tokens'
import { ConfigurationService } from './configuration.service'

const log = vi.hoisted(() => vi.fn())

vi.mock('../utils/logger.utils', () => ({
  createLogger: (name: string) => ({
    debug: (...args: unknown[]) => log(name, 'debug', ...args),
    info: (...args: unknown[]) => log(name, 'info', ...args),
    warn: (...args: unknown[]) => log(name, 'warn', ...args),
    error: (...args: unknown[]) => log(name, 'error', ...args),
  }),
}))

const inlinedMessage = 'ENV resolved from injected config'
const skippedMessage =
  '📢 TKA001: Remote config load is disabled. To enable it, remove the "skipRemoteConfigLoad" key in your environment.json'

function setup(appConfig?: Record<string, string>) {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      appConfig ? { provide: APP_CONFIG, useValue: appConfig } : [],
    ],
  })
  const service = TestBed.inject(ConfigurationService)
  service.config$ = FakeTopic.create<Config>()
  return { service, http: TestBed.inject(HttpTestingController) }
}

describe('ConfigurationService init', () => {
  beforeEach(() => {
    log.mockClear()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('given an inlined config, when init runs, then it is published merged over the defaults', async () => {
    vi.stubGlobal('APP_CONFIG', { b: 'inlined', c: 'inlined' })
    const { service, http } = setup({ a: 'default', b: 'default', skipRemoteConfigLoad: 'true' })

    await expect(service.init()).resolves.toBe(true)

    expect(await service.getConfig()).toEqual({
      a: 'default',
      b: 'inlined',
      c: 'inlined',
      skipRemoteConfigLoad: 'true',
    })
    expect(log.mock.calls).toEqual([['ConfigurationService', 'info', inlinedMessage]])
    http.verify()
  })

  it('given remote loading is skipped, when init runs, then the defaults are published and a hint is logged', async () => {
    const { service, http } = setup({ a: 'default', skipRemoteConfigLoad: 'true' })

    await service.init()

    expect(await service.getConfig()).toEqual({ a: 'default', skipRemoteConfigLoad: 'true' })
    expect(log.mock.calls).toEqual([['ConfigurationService', 'info', skippedMessage]])
    http.verify()
  })

  it('given a remote config url, when init runs, then the loaded config is published merged over the defaults', async () => {
    const { service, http } = setup({ a: 'default', b: 'default', remoteConfigURL: 'remote/env.json' })

    const initialised = service.init()
    http.expectOne('remote/env.json').flush({ b: 'remote' })
    await initialised

    expect(await service.getConfig()).toEqual({ a: 'default', b: 'remote', remoteConfigURL: 'remote/env.json' })
    expect(log).not.toHaveBeenCalled()
  })

  it('given no default config, when init runs, then the config is loaded from assets/env.json', async () => {
    const { service, http } = setup()

    const initialised = service.init()
    http.expectOne('assets/env.json').flush({ b: 'remote' })
    await initialised

    expect(await service.getConfig()).toEqual({ b: 'remote' })
  })

  it('given the remote config load fails, when init runs, then it rejects and logs the error', async () => {
    const { service, http } = setup()

    const initialised = service.init()
    http.expectOne('assets/env.json').flush('missing', { status: 404, statusText: 'Not Found' })

    await expect(initialised).rejects.toMatchObject({ status: 404 })
    expect(log).toHaveBeenCalledWith(
      'ConfigurationService',
      'error',
      'Failed to load env configuration',
      expect.objectContaining({ status: 404 })
    )
  })
})
