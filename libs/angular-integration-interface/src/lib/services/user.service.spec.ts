import { TestBed } from '@angular/core/testing'
import { FakeTopic } from '@onecx/accelerator'
import { UserService } from './user.service'

describe('UserService permissions', () => {
  let userService: UserService

  beforeEach(async () => {
    userService = TestBed.inject(UserService)
    userService.permissionsTopic$ = FakeTopic.create<string[]>()
    await userService.permissionsTopic$.publish(['a', 'b'])
  })

  it('given a granted permission, when checked, then it is true', async () => {
    await expect(userService.hasPermission('a')).resolves.toBe(true)
  })

  it('given a missing permission, when checked, then it is false', async () => {
    await expect(userService.hasPermission('x')).resolves.toBe(false)
  })

  it.each([undefined, ''])('given the key "%s", when checked, then it is true', async (key) => {
    await expect(userService.hasPermission(key)).resolves.toBe(true)
  })

  it('given an array of granted permissions, when checked, then it is true', async () => {
    await expect(userService.hasPermission(['a', 'b'])).resolves.toBe(true)
  })

  it('given an array with one missing permission, when checked, then it is false', async () => {
    await expect(userService.hasPermission(['a', 'x'])).resolves.toBe(false)
  })

  it('given published permissions, when getPermissions is subscribed, then they are emitted', () => {
    const received: string[][] = []

    userService.getPermissions().subscribe((permissions) => received.push(permissions))

    expect(received).toEqual([['a', 'b']])
  })

  it('given a topic was set, when permissionsTopic$ is read, then it is the set topic', () => {
    const own = FakeTopic.create<string[]>()

    userService.permissionsTopic$ = own

    expect(userService.permissionsTopic$).toBe(own)
  })
})
