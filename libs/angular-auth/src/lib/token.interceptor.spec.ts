import { HttpClient, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { AppStateService } from '@onecx/angular-integration-interface'
import { IsAuthenticatedTopic } from '@onecx/integration-interface'
import { firstValueFrom } from 'rxjs'
import { provideTokenInterceptor } from './angular-auth.module'
import { AuthProxyService } from './auth-proxy.service'

function createAuthProxy() {
  let token = 'expired'
  return {
    updateTokenIfNeeded: vi.fn(async () => {
      token = 'fresh'
      return true
    }),
    getHeaderValues: () => ({ Authorization: `Bearer ${token}`, 'apm-principal-token': 'id-token' }),
  }
}

describe('TokenInterceptor', () => {
  let isAuthenticated$: IsAuthenticatedTopic
  let authProxy: ReturnType<typeof createAuthProxy>
  let http: HttpClient
  let backend: HttpTestingController

  beforeEach(() => {
    isAuthenticated$ = new IsAuthenticatedTopic()
    authProxy = createAuthProxy()
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
        provideTokenInterceptor(),
        { provide: AuthProxyService, useValue: authProxy },
        { provide: AppStateService, useValue: { isAuthenticated$ } },
      ],
    })
    http = TestBed.inject(HttpClient)
    backend = TestBed.inject(HttpTestingController)
  })

  afterEach(() => {
    backend.verify()
    isAuthenticated$.destroy()
  })

  function sentRequest(url: string) {
    return vi.waitFor(() => backend.expectOne(url))
  }

  it('given authentication is not initialized, when a request is made, then it waits for it', async () => {
    http.get('/api/test').subscribe()
    await new Promise((resolve) => setTimeout(resolve))
    backend.expectNone('/api/test')

    await isAuthenticated$.publish()

    const request = await sentRequest('/api/test')
    request.flush({})
  })

  it('given authentication is initialized, when a request is made, then it carries the refreshed token', async () => {
    await isAuthenticated$.publish()

    http.get('/api/test').subscribe()
    const request = await sentRequest('/api/test')

    expect(request.request.headers.get('Authorization')).toBe('Bearer fresh')
    expect(request.request.headers.get('apm-principal-token')).toBe('id-token')
    request.flush({})
  })

  it('given a request has its own header, when it is sent, then the header is kept', async () => {
    await isAuthenticated$.publish()

    http.get('/api/test', { headers: { 'x-custom': 'value' } }).subscribe()
    const request = await sentRequest('/api/test')

    expect(request.request.headers.get('x-custom')).toBe('value')
    expect(request.request.headers.get('Authorization')).toBe('Bearer fresh')
    request.flush({})
  })

  it('given an asset is requested before initialization, when it is sent, then no token is added', () => {
    http.get('/assets/config.json').subscribe()

    const request = backend.expectOne('/assets/config.json')

    expect(request.request.headers.keys()).toEqual([])
    expect(authProxy.updateTokenIfNeeded).not.toHaveBeenCalled()
    request.flush({})
  })

  it('given the token refresh fails, when a request is made, then the caller gets the error', async () => {
    const failure = new Error('refresh failed')
    authProxy.updateTokenIfNeeded.mockRejectedValue(failure)
    await isAuthenticated$.publish()

    const response = firstValueFrom(http.get('/api/test'))

    await expect(response).rejects.toBe(failure)
    backend.expectNone('/api/test')
  })
})
