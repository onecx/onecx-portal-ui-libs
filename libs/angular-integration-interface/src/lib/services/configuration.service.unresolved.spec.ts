import { provideHttpClient } from '@angular/common/http'
import { TestBed } from '@angular/core/testing'
import { FakeTopic } from '@onecx/accelerator'
import { Config } from '@onecx/integration-interface'
import { APP_CONFIG } from '../api/injection-tokens'
import { ConfigurationService } from './configuration.service'

// Models a resolver outside its typed contract: it yields no config at all.
vi.mock('@onecx/integration-interface', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@onecx/integration-interface')>()),
  resolveConfigPayload: async () => ({ config: undefined, source: 'remote' }),
}))

describe('ConfigurationService init without a resolved config', () => {
  it('given no resolved config, when init runs, then the defaults are published', async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), { provide: APP_CONFIG, useValue: { a: 'default' } }],
    })
    const service = TestBed.inject(ConfigurationService)
    service.config$ = FakeTopic.create<Config>()

    await service.init()

    expect(await service.getConfig()).toEqual({ a: 'default' })
  })
})
