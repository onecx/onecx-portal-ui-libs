import {
  ModuleFederation,
  resetFederationGlobalInfo,
  setGlobalFederationInstance,
} from '@module-federation/runtime-core'
import { getShellMfInstance } from './get-load-remote-entry-options.utils'

declare global {
  var onecxFederationInstance: ModuleFederation | undefined
}

function register(name: string): ModuleFederation {
  const instance = new ModuleFederation({ name, remotes: [] })
  setGlobalFederationInstance(instance)
  return instance
}

describe('getShellMfInstance', () => {
  let previous: ModuleFederation | undefined

  beforeEach(() => {
    previous = globalThis.onecxFederationInstance
    globalThis.onecxFederationInstance = undefined
    resetFederationGlobalInfo()
  })

  afterEach(() => {
    globalThis.onecxFederationInstance = previous
    resetFederationGlobalInfo()
  })

  it('given a global shell instance, when requested, then it wins over the registry', () => {
    register('onecx_shell_ui')
    const instance = new ModuleFederation({ name: 'global', remotes: [] })
    globalThis.onecxFederationInstance = instance

    const result = getShellMfInstance()

    expect(result).toBe(instance)
  })

  it('given a registry with onecx_shell_ui, when requested, then that instance is returned', () => {
    register('other')
    const shell = register('onecx_shell_ui')

    const result = getShellMfInstance()

    expect(result).toBe(shell)
  })

  it('given a registry with onecx-shell-ui, when requested, then that instance is returned', () => {
    register('other')
    const shell = register('onecx-shell-ui')

    const result = getShellMfInstance()

    expect(result).toBe(shell)
  })

  it('given a registry without a shell, when requested, then nothing is returned', () => {
    register('other')

    const result = getShellMfInstance()

    expect(result).toBeNull()
  })
})
