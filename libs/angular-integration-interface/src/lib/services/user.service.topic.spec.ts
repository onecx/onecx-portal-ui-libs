import { TestBed } from '@angular/core/testing'
import { PermissionsTopic, UserProfile, UserProfileTopic } from '@onecx/integration-interface'
import { UserService } from './user.service'

const topics: (PermissionsTopic | UserProfileTopic)[] = []

function createTopic<T extends PermissionsTopic | UserProfileTopic>(topic: T): T {
  topics.push(topic)
  return topic
}

const profile: UserProfile = { userId: 'user', person: {}, settings: { locales: ['fr'] } }

describe('UserService topics', () => {
  let userService: UserService

  beforeEach(() => {
    vi.stubGlobal('navigator', { languages: ['de'] })
    userService = TestBed.inject(UserService)
  })

  afterEach(() => {
    topics.splice(0).forEach((topic) => topic.destroy())
    vi.unstubAllGlobals()
  })

  it('given only permissions were published, when the profile follows, then isInitialized resolves only then', async () => {
    const resolved = vi.fn()
    userService.isInitialized.then(resolved)

    await createTopic(new PermissionsTopic()).publish(['a'])
    await expect(userService.hasPermission('a')).resolves.toBe(true)
    const before = resolved.mock.calls.length
    await createTopic(new UserProfileTopic()).publish(profile)

    await vi.waitFor(() => expect(resolved).toHaveBeenCalled())
    expect(before).toBe(0)
  })

  it('given only a profile was published, when permissions follow, then isInitialized resolves only then', async () => {
    const resolved = vi.fn()
    userService.isInitialized.then(resolved)

    await createTopic(new UserProfileTopic()).publish(profile)
    await vi.waitFor(() => expect(userService.lang$.getValue()).toBe('fr'))
    const before = resolved.mock.calls.length
    await createTopic(new PermissionsTopic()).publish(['a'])

    await vi.waitFor(() => expect(resolved).toHaveBeenCalled())
    expect(before).toBe(0)
  })

  it('given the service was destroyed, when a profile is published, then the language does not change', async () => {
    const control: UserProfile[] = []
    createTopic(new UserProfileTopic()).subscribe((value) => control.push(value))

    userService.ngOnDestroy()
    await createTopic(new UserProfileTopic()).publish(profile)

    await vi.waitFor(() => expect(control).toContainEqual(profile))
    expect(userService.lang$.getValue()).toBe('de')
  })

  it('given the service was destroyed, when permissions are published, then they are not received', async () => {
    const received: string[][] = []
    const control: string[][] = []
    userService.getPermissions().subscribe((value) => received.push(value))
    createTopic(new PermissionsTopic()).subscribe((value) => control.push(value))

    userService.ngOnDestroy()
    await createTopic(new PermissionsTopic()).publish(['late'])

    await vi.waitFor(() => expect(control).toContainEqual(['late']))
    expect(received).toEqual([])
  })

  it('given permissions were never used, when the service is destroyed, then nothing fails', () => {
    expect(() => userService.ngOnDestroy()).not.toThrow()
  })
})
