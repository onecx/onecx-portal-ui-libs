import { Injector, Provider } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { UserService } from '@onecx/angular-integration-interface'
import {
  HAS_PERMISSION_CHECKER,
  HasPermissionChecker,
  provideAlwaysGrantPermissionChecker,
  providePermissionChecker,
} from './has-permission-checker'

const userService: HasPermissionChecker = { hasPermission: async () => false }
const customChecker: HasPermissionChecker = { hasPermission: async () => false }

function injectChecker(providers: Array<Provider | Provider[]>): HasPermissionChecker {
  TestBed.configureTestingModule({ providers })
  return TestBed.inject(HAS_PERMISSION_CHECKER)
}

describe('permission checker providers', () => {
  it.each(['any', ['first', 'second']])(
    'given the always grant checker, when %s is checked, then the permission is granted',
    async (permissionKey) => {
      const checker = injectChecker([provideAlwaysGrantPermissionChecker()])

      await expect(checker.hasPermission(permissionKey)).resolves.toBe(true)
    }
  )

  it('given a user service and no parent checker, when the checker is injected, then the user service answers', () => {
    const checker = injectChecker([{ provide: UserService, useValue: userService }, providePermissionChecker()])

    expect(checker).toBe(userService)
    expect(TestBed.inject(HAS_PERMISSION_CHECKER)).toBe(checker)
  })

  it('given a parent checker, when the checker is injected in a child, then the parent checker is returned', () => {
    TestBed.configureTestingModule({
      providers: [
        { provide: UserService, useValue: userService },
        { provide: HAS_PERMISSION_CHECKER, useValue: customChecker },
      ],
    })
    const child = Injector.create({ providers: providePermissionChecker(), parent: TestBed.inject(Injector) })

    expect(child.get(HAS_PERMISSION_CHECKER)).toBe(customChecker)
  })

  it('given the token, when it is named in an error message, then it is called hasPermission', () => {
    expect(HAS_PERMISSION_CHECKER.toString()).toBe('InjectionToken hasPermission')
  })
})
