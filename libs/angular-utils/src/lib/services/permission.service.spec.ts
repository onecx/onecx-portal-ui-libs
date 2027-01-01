import { Injector } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { Topic } from '@onecx/accelerator'
import { UserService } from '@onecx/angular-integration-interface'
import { PermissionsTopic } from '@onecx/integration-interface'
import { firstValueFrom, of } from 'rxjs'
import { HAS_PERMISSION_CHECKER, HasPermissionChecker } from '../utils/has-permission-checker'
import { PermissionService } from './permission.service'

type UserServiceFake = Pick<UserService, 'hasPermission' | 'getPermissions'>

function createUserService(permissions: string[] = []) {
  return {
    hasPermission: vi.fn<UserServiceFake['hasPermission']>().mockResolvedValue(true),
    getPermissions: vi.fn<UserServiceFake['getPermissions']>().mockReturnValue(of(permissions)),
  }
}

function createDelegatingChecker(answer: Promise<boolean>) {
  return { hasPermission: vi.fn<HasPermissionChecker['hasPermission']>().mockReturnValue(answer) }
}

function createListingChecker(permissions: string[]) {
  return {
    ...createDelegatingChecker(Promise.resolve(false)),
    getPermissions: vi.fn<() => ReturnType<UserServiceFake['getPermissions']>>().mockReturnValue(of(permissions)),
  }
}

function injectService(userService: UserServiceFake | null, checker?: HasPermissionChecker): PermissionService {
  TestBed.configureTestingModule({
    providers: [
      // null instead of no provider: the root UserService would be created otherwise
      { provide: UserService, useValue: userService },
      { provide: HAS_PERMISSION_CHECKER, useValue: checker ?? null },
      PermissionService,
    ],
  })
  return TestBed.inject(PermissionService)
}

describe('PermissionService with a checker that lists permissions', () => {
  it.each([
    ['a', true],
    ['c', false],
    [['a', 'b'], true],
    [['a', 'c'], false],
  ])('given the permissions a and b, when %s is checked, then the result is %s', async (key, expected) => {
    const service = injectService(null, createListingChecker(['a', 'b']))

    const result = await firstValueFrom(service.hasPermission(key))

    expect(result).toBe(expected)
  })
})

describe('PermissionService with a permission list from another application', () => {
  const topics: { destroy(): void }[] = []

  afterEach(() => {
    topics.splice(0).forEach((topic) => topic.destroy())
  })

  it('given a list is missing, when several permissions are checked, then they are denied', async () => {
    const permissions = new PermissionsTopic()
    // A wire peer outside the typed contract: another application publishes no list.
    const peer = new Topic<unknown>('permissions', 1)
    topics.push(permissions, peer)
    const checker = {
      ...createDelegatingChecker(Promise.resolve(true)),
      getPermissions: () => permissions.asObservable(),
    }
    const service = injectService(null, checker)
    await peer.publish(null)

    const result = await firstValueFrom(service.hasPermission(['a']))

    expect(result).toBe(false)
  })
})

describe('PermissionService delegating to a checker', () => {
  it('given a checker denies, when a key is checked, then false is emitted for that key', async () => {
    const checker = createDelegatingChecker(Promise.resolve(false))
    const service = injectService(null, checker)

    const result = await firstValueFrom(service.hasPermission('x'))

    expect(result).toBe(false)
    expect(checker.hasPermission).toHaveBeenCalledWith('x')
  })

  it('given a checker and a UserService, when a key is checked, then the checker decides', async () => {
    const userService = createUserService()
    const service = injectService(userService, createDelegatingChecker(Promise.resolve(false)))

    const result = await firstValueFrom(service.hasPermission('x'))

    expect(result).toBe(false)
    expect(userService.hasPermission).not.toHaveBeenCalled()
  })

  it('given only a UserService, when a key is checked, then the UserService decides', async () => {
    const userService = createUserService()
    const service = injectService(userService)

    const result = await firstValueFrom(service.hasPermission('x'))

    expect(result).toBe(true)
    expect(userService.hasPermission).toHaveBeenCalledWith('x')
  })

  it('given equal key arrays, when checked twice, then the same observable is reused and asked once', () => {
    const checker = createDelegatingChecker(Promise.resolve(true))
    const service = injectService(null, checker)

    const first = service.hasPermission(['a', 'b'])
    const second = service.hasPermission(['a', 'b'])

    expect(second).toBe(first)
    expect(checker.hasPermission).toHaveBeenCalledTimes(1)
    expect(checker.hasPermission).toHaveBeenCalledWith(['a', 'b'])
  })
})

describe('PermissionService providers and permission list', () => {
  it('given an injector that cannot resolve a UserService, when a checker is provided, then it decides', async () => {
    const checker = createDelegatingChecker(Promise.resolve(true))
    const injector = Injector.create({
      providers: [
        { provide: HAS_PERMISSION_CHECKER, useValue: checker },
        { provide: PermissionService, deps: [] },
      ],
    })

    const result = await firstValueFrom(injector.get(PermissionService).hasPermission('x'))

    expect(result).toBe(true)
  })

  it('given neither a checker nor a UserService, when injected, then an error names both', () => {
    expect(() => injectService(null)).toThrow(
      'UserService or HasPermissionChecker have to be provided to check permissions!'
    )
  })

  it('given no UserService, when the permissions are requested, then undefined is emitted', async () => {
    const service = injectService(null, createDelegatingChecker(Promise.resolve(true)))

    const result = await firstValueFrom(service.getPermissions())

    expect(result).toBeUndefined()
  })

  it('given a UserService with permissions, when they are requested, then they are emitted', async () => {
    const service = injectService(createUserService(['p1', 'p2']))

    const result = await firstValueFrom(service.getPermissions())

    expect(result).toEqual(['p1', 'p2'])
  })
})
