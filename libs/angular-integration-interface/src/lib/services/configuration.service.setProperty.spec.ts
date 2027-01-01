import { provideHttpClient } from '@angular/common/http'
import { TestBed } from '@angular/core/testing'
import { FakeTopic } from '@onecx/accelerator'
import { Config } from '@onecx/integration-interface'
import { CONFIG_KEY } from '../model/config-key.model'
import { ConfigurationService } from './configuration.service'

const log = vi.hoisted(() => vi.fn())

vi.mock('../utils/logger.utils', () => ({
  createLogger: (name: string) => ({
    error: (...args: unknown[]) => log(name, 'error', ...args),
  }),
}))

// Models a caller built against a newer key list than the service knows: IS_SHELL is not listed.
vi.mock('../model/config-key.model', async (importOriginal) => {
  const { CONFIG_KEY } = await importOriginal<typeof import('../model/config-key.model')>()
  return { CONFIG_KEY: Object.defineProperty({ ...CONFIG_KEY }, 'IS_SHELL', { enumerable: false }) }
})

describe('ConfigurationService properties', () => {
  let configuration: ConfigurationService

  beforeEach(async () => {
    log.mockClear()
    TestBed.configureTestingModule({ providers: [provideHttpClient()] })
    configuration = TestBed.inject(ConfigurationService)
    configuration.config$ = FakeTopic.create<Config>()
    await configuration.config$.publish({ [CONFIG_KEY.APP_VERSION]: '1.0.0', [CONFIG_KEY.IS_SHELL]: 'stored' })
  })

  it('given a known key, when getProperty is called, then the value is returned and nothing is logged', async () => {
    const value = await configuration.getProperty(CONFIG_KEY.APP_VERSION)

    expect(value).toBe('1.0.0')
    expect(log).not.toHaveBeenCalled()
  })

  it('given an unknown key, when getProperty is called, then the stored value is returned and an error is logged', async () => {
    const value = await configuration.getProperty(CONFIG_KEY.IS_SHELL)

    expect(value).toBe('stored')
    expect(log).toHaveBeenCalledWith('ConfigurationService', 'error', 'Invalid config key ', 'IS_SHELL')
  })

  it('given a consumer holding the config, when setProperty adds a key, then the held object is unchanged', async () => {
    const held = await configuration.getConfig()

    await configuration.setProperty('b', '2')

    expect(held).toEqual({ APP_VERSION: '1.0.0', [CONFIG_KEY.IS_SHELL]: 'stored' })
    expect(await configuration.getConfig()).toEqual({ APP_VERSION: '1.0.0', [CONFIG_KEY.IS_SHELL]: 'stored', b: '2' })
  })

  it('given an existing key, when setProperty is called, then getProperty returns the new value', async () => {
    await configuration.setProperty(CONFIG_KEY.APP_VERSION, '2.0.0')

    expect(await configuration.getProperty(CONFIG_KEY.APP_VERSION)).toBe('2.0.0')
  })

  it('given two setProperty calls at the same time, when both complete, then both keys are in the config', async () => {
    await Promise.all([configuration.setProperty('b', '2'), configuration.setProperty('c', '3')])

    expect(await configuration.getConfig()).toEqual({
      APP_VERSION: '1.0.0',
      [CONFIG_KEY.IS_SHELL]: 'stored',
      b: '2',
      c: '3',
    })
  })

  it('given a topic was set, when config$ is read, then it is the set topic', () => {
    const own = FakeTopic.create<Config>()

    configuration.config$ = own

    expect(configuration.config$).toBe(own)
  })
})
