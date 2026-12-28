import { resolveGuardRedirect } from './guard-redirect'

describe('resolveGuardRedirect', () => {
  it('given a redirect inside the app base, returns its canonical path with search and hash', () => {
    expect(resolveGuardRedirect({ redirectTo: '/app/login?next=1#top' }, '/app')).toBe('/app/login?next=1#top')
  })

  it.each([
    ['a protocol-relative URL', '//evil.example/app', '/app'],
    ['a path outside the app base', '/other/login', '/app'],
    ['a prefix that only shares characters with the app base', '/apple', '/app'],
    ['a redirect when the app base is unknown', '/app/login', undefined],
  ])('given %s, fails closed', (_label, redirectTo, appBasePath) => {
    expect(resolveGuardRedirect({ redirectTo }, appBasePath)).toBeUndefined()
  })

  it('given a URL that cannot be parsed, fails closed', () => {
    const urlSpy = jest.spyOn(globalThis, 'URL').mockImplementationOnce(() => {
      throw new TypeError('Invalid URL')
    })

    expect(resolveGuardRedirect({ redirectTo: '/app/login' }, '/app')).toBeUndefined()
    urlSpy.mockRestore()
  })
})
