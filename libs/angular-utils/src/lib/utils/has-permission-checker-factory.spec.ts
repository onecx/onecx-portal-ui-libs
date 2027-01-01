import { Injector } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { UserService } from '@onecx/angular-integration-interface'
import { UserServiceMock, provideUserServiceMock } from '@onecx/angular-integration-interface/mocks'
import { HasPermissionChecker } from './has-permission-checker'
import { hasPermissionCheckerFactory } from './has-permission-checker-factory'

describe('hasPermissionCheckerFactory', () => {
  it('given a custom checker, when the factory is called, then exactly that checker is returned', () => {
    const checker: HasPermissionChecker = { hasPermission: vi.fn<HasPermissionChecker['hasPermission']>() }

    const result = hasPermissionCheckerFactory(TestBed.inject(Injector), checker)

    expect(result).toBe(checker)
  })

  it('given no checker is provided, when the factory is called, then the root UserService is returned', () => {
    const result = hasPermissionCheckerFactory(TestBed.inject(Injector), null)

    expect(result).toBe(TestBed.inject(UserService))
  })

  it('given no checker and a provided UserService, when the factory is called, then that UserService is returned', () => {
    TestBed.configureTestingModule({ providers: [provideUserServiceMock()] })

    const result = hasPermissionCheckerFactory(TestBed.inject(Injector), null)

    expect(result).toBe(TestBed.inject(UserServiceMock))
  })
})
