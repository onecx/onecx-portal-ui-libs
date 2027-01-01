import { TestBed } from '@angular/core/testing'
import { AppStateService } from '@onecx/angular-integration-interface'
import { AppStateServiceMock, provideAppStateServiceMock } from '@onecx/angular-integration-interface/mocks'
import { ReplaySubject } from 'rxjs'
import { RemoteComponentConfig } from '../model/remote-component-config.model'
import { getScopeIdentifier, scopeIdFromProductNameAndAppId, scopeIdentifierToVariablePrefix } from './scope.utils'

const errors = vi.hoisted(() => vi.fn<(location: string, message: string) => void>())

vi.mock('./logger.utils', () => ({
  createLogger: (location: string) => ({ error: (message: string) => errors(location, message) }),
}))

const validateHint = 'Please validate the microfrontend and remote components configuration.'

async function createAppState(productName: string, appId: string): Promise<AppStateService> {
  TestBed.configureTestingModule({ providers: [provideAppStateServiceMock()] })
  await TestBed.inject(AppStateServiceMock).currentMfe$.publish({
    mountPath: '/',
    remoteBaseUrl: '.',
    baseHref: '/',
    shellName: 'shell',
    productName,
    appId,
  })
  return TestBed.inject(AppStateService)
}

function createRemoteComponentConfig(productName: string, appId: string): ReplaySubject<RemoteComponentConfig> {
  const config = new ReplaySubject<RemoteComponentConfig>(1)
  config.next({ productName, appId, baseUrl: '/', permissions: [] })
  return config
}

beforeEach(() => {
  errors.mockClear()
})

describe('getScopeIdentifier', () => {
  it('given style scoping is skipped, when the identifier is requested, then it is empty', async () => {
    const appState = await createAppState('p', 'a')

    const result = await getScopeIdentifier(appState, true, createRemoteComponentConfig('rc', 'rc-app'))

    expect(result).toBe('')
  })

  it('given a remote component config, when the identifier is requested, then it is built from the config', async () => {
    const appState = await createAppState('mfe', 'mfe-app')

    const result = await getScopeIdentifier(appState, false, createRemoteComponentConfig('p', 'a'))

    expect(result).toBe('p|a')
  })

  it('given no remote component config, when the identifier is requested, then it is built from the current MFE', async () => {
    const appState = await createAppState('p', 'a')

    const result = await getScopeIdentifier(appState)

    expect(result).toBe('p|a')
  })
})

describe('scopeIdFromProductNameAndAppId', () => {
  it('given both parts, when the id is created, then no error is logged', () => {
    const result = scopeIdFromProductNameAndAppId('p', 'a')

    expect(result).toBe('p|a')
    expect(errors).not.toHaveBeenCalled()
  })

  it('given an empty product name, when the id is created, then an error names the product and the id is returned', () => {
    const result = scopeIdFromProductNameAndAppId('', 'a')

    expect(result).toBe('|a')
    expect(errors.mock.calls).toEqual([
      [
        'scope.utils',
        `Error while creating scope id for: productName = , appId = a. Name of the product is empty. ${validateHint}`,
      ],
    ])
  })

  it('given an empty app id, when the id is created, then an error names the application id and the id is returned', () => {
    const result = scopeIdFromProductNameAndAppId('p', '')

    expect(result).toBe('p|')
    expect(errors.mock.calls).toEqual([
      [
        'scope.utils',
        `Error while creating scope id for: productName = p, appId = . Id of the application is empty. ${validateHint}`,
      ],
    ])
  })
})

describe('scopeIdentifierToVariablePrefix', () => {
  it('given a scope id with separators, when converted, then only letters, digits and dashes remain', () => {
    const result = scopeIdentifierToVariablePrefix('onecx-workspace|onecx-workspace-ui')

    expect(result).toBe('--onecx-workspace-onecx-workspace-ui-')
  })

  it('given several special characters, when converted, then each one becomes a dash', () => {
    const result = scopeIdentifierToVariablePrefix('Product.1|App_2')

    expect(result).toBe('--Product-1-App-2-')
  })
})
