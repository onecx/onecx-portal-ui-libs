import { ApplicationInitStatus } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import {
  ConfigurationServiceMock,
  provideAppStateServiceMock,
  provideConfigurationServiceMock,
} from '@onecx/angular-integration-interface/mocks'
import { AuthServiceWrapper } from './auth-service-wrapper'
import { removeShellGlobals } from './auth-service-wrapper.spec-setup'
import { DisabledAuthService } from './auth_services/disabled-auth.service'
import { KeycloakAuthService } from './auth_services/keycloak-auth.service'
import { provideAuthService } from './provide-auth-service'

function configure(init: AuthServiceWrapper['init']) {
  const wrapper: Pick<AuthServiceWrapper, 'init'> = { init }
  TestBed.configureTestingModule({
    providers: [
      provideConfigurationServiceMock(),
      provideAuthService(),
      { provide: AuthServiceWrapper, useValue: wrapper },
    ],
  })
  const status = TestBed.inject(ApplicationInitStatus)
  return { status, configuration: TestBed.inject(ConfigurationServiceMock) }
}

describe('provideAuthService', () => {
  describe('on application initialization', () => {
    const init = vi.fn<AuthServiceWrapper['init']>()

    beforeEach(() => {
      init.mockReset().mockResolvedValue(true)
    })

    it('given a configuration that is not loaded yet, when the application starts, then authentication is not started', async () => {
      configure(init)
      // A macrotask: everything that does not wait for the configuration has run by then.
      await new Promise((resolve) => setTimeout(resolve))

      expect(init).not.toHaveBeenCalled()
    })

    it('given the configuration gets loaded, when the application is initialized, then authentication is started', async () => {
      const { status, configuration } = configure(init)

      await configuration.init()
      await status.donePromise

      expect(init).toHaveBeenCalled()
    })

    it('given authentication fails to start, when the application is initialized, then the initialization fails with that error', async () => {
      const failure = new Error('no auth server')
      init.mockRejectedValue(failure)
      const { status, configuration } = configure(init)

      await configuration.init()

      await expect(status.donePromise).rejects.toBe(failure)
    })
  })

  describe('registered services', () => {
    beforeEach(() => {
      TestBed.configureTestingModule({
        providers: [provideConfigurationServiceMock(), provideAppStateServiceMock(), provideAuthService()],
      })
    })

    afterEach(() => {
      removeShellGlobals()
    })

    it.each([
      ['AuthServiceWrapper', AuthServiceWrapper],
      ['KeycloakAuthService', KeycloakAuthService],
      ['DisabledAuthService', DisabledAuthService],
    ])('given the providers, when %s is injected, then it is available', (_name, service) => {
      expect(TestBed.inject<unknown>(service)).toBeInstanceOf(service)
    })
  })
})
