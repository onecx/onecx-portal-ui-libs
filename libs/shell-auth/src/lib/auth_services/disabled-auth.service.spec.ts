import { DisabledAuthService } from './disabled-auth.service'

describe('DisabledAuthService', () => {
  let service: DisabledAuthService

  beforeEach(() => {
    service = new DisabledAuthService()
  })

  it('given authentication is disabled, when it is initialized, then it reports success', async () => {
    await expect(service.init()).resolves.toBe(true)
  })

  it('given authentication is disabled, when the access token is requested, then it is empty', () => {
    expect(service.getAccessToken()).toBe('')
  })

  it('given authentication is disabled, when the id token is requested, then it is empty', () => {
    expect(service.getIdToken()).toBe('')
  })

  it('given authentication is disabled, when a token update is requested, then it reports success', async () => {
    await expect(service.updateTokenIfNeeded()).resolves.toBe(true)
  })

  it('given authentication is disabled, when the header values are requested, then there are none', () => {
    expect(service.getHeaderValues()).toEqual({})
  })

  describe('logout', () => {
    beforeEach(() => {
      vi.stubGlobal('location', { href: 'https://shell.example/admin' })
    })

    afterEach(() => {
      vi.unstubAllGlobals()
    })

    it('given authentication is disabled, when the user logs out, then the browser goes to the OneCX page', () => {
      service.logout()

      expect(window.location.href).toBe('https://github.com/onecx/')
    })
  })
})
