import type { AxiosAdapter } from 'axios'
import { authServiceProxy, MISSING_PROXY_ERROR } from './auth-proxy-service'
import { axiosFactory } from './axios'

const adapter: AxiosAdapter = (config) =>
  Promise.resolve({ data: {}, status: 200, statusText: 'OK', headers: {}, config })

function givenShellProxy(headerValues: Record<string, string>) {
  vi.spyOn(authServiceProxy, 'getHeaderValues').mockReturnValue(headerValues)
  return vi.spyOn(authServiceProxy, 'updateTokenIfNeeded').mockResolvedValue(true)
}

async function sentHeaders(url = '/api/data') {
  const response = await axiosFactory().get(url, { adapter })
  return response.config.headers
}

afterEach(() => {
  vi.restoreAllMocks()
  delete window.onecxAuth
})

describe('axiosFactory request authentication', () => {
  it('given an asset url, when the request is sent, then no token update is requested', async () => {
    const update = givenShellProxy({ Authorization: 'Bearer t' })

    await sentHeaders('/mfe/assets/i18n/en.json')

    expect(update).not.toHaveBeenCalled()
  })

  it('given an asset url, when the request is sent, then no auth header is set', async () => {
    givenShellProxy({ Authorization: 'Bearer t' })

    const headers = await sentHeaders('/mfe/assets/i18n/en.json')

    expect(headers.has('Authorization')).toBe(false)
  })

  it('given an API url, when the request is sent, then the token is updated before the headers are read', async () => {
    let token = 'Bearer old'
    vi.spyOn(authServiceProxy, 'getHeaderValues').mockImplementation(() => ({ Authorization: token }))
    vi.spyOn(authServiceProxy, 'updateTokenIfNeeded').mockImplementation(async () => {
      await Promise.resolve()
      token = 'Bearer new'
      return true
    })

    const headers = await sentHeaders()

    expect(headers.get('Authorization')).toBe('Bearer new')
  })

  it('given an empty header value, when the request is sent, then that header is not set', async () => {
    givenShellProxy({ Authorization: 'Bearer t', 'apm-principal-token': '' })

    const headers = await sentHeaders()

    expect(headers.has('apm-principal-token')).toBe(false)
  })

  it('given a shell whose proxy returns no header map, when the request is sent, then it succeeds', async () => {
    vi.spyOn(authServiceProxy, 'updateTokenIfNeeded').mockResolvedValue(true)
    vi.spyOn(authServiceProxy, 'getHeaderValues').mockImplementation(vi.fn<() => Record<string, string>>())

    await expect(axiosFactory().get('/api/data', { adapter })).resolves.toHaveProperty('status', 200)
  })

  it('given a request without a url, when it is sent, then the auth header is set', async () => {
    givenShellProxy({ Authorization: 'Bearer t' })

    const response = await axiosFactory().request({ adapter })

    expect(response.config.headers.get('Authorization')).toBe('Bearer t')
  })
})

describe('axiosFactory token update failures', () => {
  it('given the shell proxy is missing, when a request is sent, then it continues with the header values', async () => {
    givenShellProxy({ Authorization: 'Bearer t' }).mockRejectedValue(new Error(MISSING_PROXY_ERROR))

    const headers = await sentHeaders()

    expect(headers.get('Authorization')).toBe('Bearer t')
  })

  it('given no onecxAuth global, when a request is sent, then it proceeds without auth headers', async () => {
    const headers = await sentHeaders()

    expect(headers.has('Authorization')).toBe(false)
  })

  it('given the token update rejects with another error, when a request is sent, then it fails with that error', async () => {
    const reason = new Error('token refresh failed')
    givenShellProxy({}).mockRejectedValue(reason)

    await expect(sentHeaders()).rejects.toBe(reason)
  })

  it('given the token update rejects without a reason, when a request is sent, then it fails without a reason', async () => {
    givenShellProxy({}).mockRejectedValue(undefined)

    await expect(sentHeaders()).rejects.toBeUndefined()
  })
})

describe('axiosFactory instance', () => {
  it('given a base URL, when a request is sent, then it uses the base URL', async () => {
    givenShellProxy({})

    const response = await axiosFactory('https://bff.example/api').get('/data', { adapter })

    expect(response.config.baseURL).toBe('https://bff.example/api')
  })

  it('given a new instance, when its tokens are read, then the session is not expired', () => {
    expect(axiosFactory().tokens).toEqual({ sessionExpired: false })
  })
})
