import { resolveCanActivatePaths } from './can-activate-registration.model'

describe('resolveCanActivatePaths', () => {
  it('given no appBasePath, when a factory provides an absolute fallback, then resolves the fallback path', () => {
    const path = (appBasePath: string | undefined) => appBasePath ?? '/sample-app'

    expect(resolveCanActivatePaths(path, undefined)).toEqual(['/sample-app'])
  })

  it('given no appBasePath, when a factory returns a relative path, then throws an explicit error', () => {
    const path = (appBasePath: string | undefined) => `${appBasePath}/admin/*`

    expect(() => resolveCanActivatePaths(path, undefined)).toThrow(
      'CanActivate registration paths must be absolute paths starting with "/"'
    )
  })
})
