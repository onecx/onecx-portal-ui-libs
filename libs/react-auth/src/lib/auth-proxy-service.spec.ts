import { AuthServiceProxy, MISSING_PROXY_ERROR } from './auth-proxy-service'

type ShellProxy = NonNullable<NonNullable<NonNullable<Window['onecxAuth']>['authServiceProxy']>['v1']>

function givenShellProxy(overrides: Partial<ShellProxy>): void {
  const v1: ShellProxy = {
    getHeaderValues: () => ({}),
    updateTokenIfNeeded: () => Promise.resolve(false),
    ...overrides,
  }
  window.onecxAuth = { authServiceProxy: { v1 } }
}

describe('AuthServiceProxy', () => {
  beforeEach(() => {
    delete window.onecxAuth
  })

  afterEach(() => {
    delete window.onecxAuth
  })

  it('given a shell proxy, when the header values are read, then its map is returned', () => {
    const headers = { Authorization: 'Bearer t' }
    givenShellProxy({ getHeaderValues: () => headers })

    expect(new AuthServiceProxy().getHeaderValues()).toBe(headers)
  })

  it('given no shell proxy, when the header values are read, then an empty map is returned', () => {
    expect(new AuthServiceProxy().getHeaderValues()).toEqual({})
  })

  it('given a shell proxy that refreshes the token, when the token is updated, then it resolves true', async () => {
    givenShellProxy({ updateTokenIfNeeded: () => Promise.resolve(true) })

    await expect(new AuthServiceProxy().updateTokenIfNeeded()).resolves.toBe(true)
  })

  it('given a shell proxy that rejects, when the token is updated, then the same error is rethrown', async () => {
    const reason = new Error('token refresh failed')
    givenShellProxy({ updateTokenIfNeeded: () => Promise.reject(reason) })

    await expect(new AuthServiceProxy().updateTokenIfNeeded()).rejects.toBe(reason)
  })

  it('given no shell proxy, when the token is updated, then it rejects with the missing proxy error', async () => {
    await expect(new AuthServiceProxy().updateTokenIfNeeded()).rejects.toThrow(MISSING_PROXY_ERROR)
  })

  it('given no shell proxy, when the token is updated, then the error asks for a newer shell', async () => {
    await expect(new AuthServiceProxy().updateTokenIfNeeded()).rejects.toThrow('update to the latest shell version')
  })
})
