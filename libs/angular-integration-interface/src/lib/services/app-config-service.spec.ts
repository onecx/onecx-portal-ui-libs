import { provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { AppConfigService } from './app-config-service'

describe('AppConfigService', () => {
  let service: AppConfigService
  let http: HttpTestingController

  function emittedConfigs() {
    const configs: Record<string, string>[] = []
    service.config$.subscribe((config) => configs.push(config))
    return configs
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [AppConfigService, provideHttpClient(), provideHttpClientTesting()],
    })
    service = TestBed.inject(AppConfigService)
    http = TestBed.inject(HttpTestingController)
  })

  it.each(['http://host/app', 'http://host/app/'])(
    'given env.json below "%s", when init is called, then config$ emits its content',
    async (baseUrl) => {
      const configs = emittedConfigs()
      const result = service.init(baseUrl)

      http.expectOne('http://host/app/assets/env.json').flush({ API_URL: 'http://api' })

      await result
      expect(configs).toStrictEqual([{}, { API_URL: 'http://api' }])
    }
  )

  it('given env.json cannot be loaded, when init is called, then it rejects and keeps the config', async () => {
    const result = service.init('/base')

    http.expectOne('/base/assets/env.json').flush('missing', { status: 404, statusText: 'Not Found' })

    await expect(result).rejects.toMatchObject({ status: 404 })
    expect(service.getConfig()).toStrictEqual({})
  })

  it('given a property, when it is read, then its value is returned', () => {
    service.setProperty('a', '1')

    expect(service.getProperty('a')).toBe('1')
  })

  it('given a missing property, when it is read, then undefined is returned', () => {
    service.setProperty('a', '1')

    expect(service.getProperty('b')).toBeUndefined()
  })

  it('given a loaded property, when another one is set, then both are in the config', async () => {
    const result = service.init('/base')
    http.expectOne('/base/assets/env.json').flush({ a: '1' })
    await result

    service.setProperty('b', '2')

    expect(service.getConfig()).toStrictEqual({ a: '1', b: '2' })
  })

  it('given a property, when it is set again, then config$ emits the new value', () => {
    service.setProperty('a', '1')
    const configs = emittedConfigs()

    service.setProperty('a', '2')

    expect(configs).toStrictEqual([{ a: '1' }, { a: '2' }])
  })
})
