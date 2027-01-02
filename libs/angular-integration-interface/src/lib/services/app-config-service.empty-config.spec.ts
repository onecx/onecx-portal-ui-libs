import { provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { AppConfigService } from './app-config-service'

describe('AppConfigService.init with the body of env.json', () => {
  let service: AppConfigService
  let http: HttpTestingController

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [AppConfigService, provideHttpClient(), provideHttpClientTesting()],
    })
    service = TestBed.inject(AppConfigService)
    http = TestBed.inject(HttpTestingController)
  })

  const respond = (body: Record<string, string> | null) => http.expectOne('/base/assets/env.json').flush(body)

  it('given an empty body, when init is called, then it rejects naming env.json', async () => {
    const result = service.init('/base')

    respond(null)

    await expect(result).rejects.toThrow('assets/env.json')
    expect(service.getConfig()).toEqual({})
  })

  it('given an empty object, when init is called, then it resolves', async () => {
    const result = service.init('/base')

    respond({})

    await expect(result).resolves.toBeUndefined()
    expect(service.getConfig()).toEqual({})
  })

  it('given a property, when init is called, then the property can be read', async () => {
    const result = service.init('/base')

    respond({ a: '1' })

    await result
    expect(service.getProperty('a')).toBe('1')
  })
})
