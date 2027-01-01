import { getShellMfInstance } from './getShellMfInstance'

const otherApp = { name: 'other-app' }

const federationWith = (instances: unknown) => vi.stubGlobal('__FEDERATION__', { __INSTANCES__: instances })

describe('getShellMfInstance', () => {
  beforeEach(() => {
    federationWith([])
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('given no federation global, when called, then it returns undefined', () => {
    vi.stubGlobal('__FEDERATION__', undefined)

    expect(getShellMfInstance()).toBeUndefined()
  })

  it('given instances of an older runtime kept by name, when called, then it returns undefined', () => {
    federationWith({ 'onecx-shell-ui': { name: 'onecx-shell-ui' } })

    expect(getShellMfInstance()).toBeUndefined()
  })

  it('given no instances, when called, then it returns undefined', () => {
    expect(getShellMfInstance()).toBeUndefined()
  })

  it('given only instances with other names, when called, then it returns undefined', () => {
    federationWith([otherApp, { name: 'another-app' }])

    expect(getShellMfInstance()).toBeUndefined()
  })

  it('given an instance named onecx-shell-ui, when called, then that instance is returned', () => {
    const shell = { name: 'onecx-shell-ui' }
    federationWith([otherApp, shell])

    expect(getShellMfInstance()).toBe(shell)
  })

  it('given an instance named onecx_shell_ui, when called, then that instance is returned', () => {
    const shell = { name: 'onecx_shell_ui' }
    federationWith([otherApp, shell])

    expect(getShellMfInstance()).toBe(shell)
  })

  it('given two shell instances, when called, then the first one is returned', () => {
    const first = { name: 'onecx-shell-ui' }
    federationWith([first, { name: 'onecx-shell-ui' }])

    expect(getShellMfInstance()).toBe(first)
  })
})
