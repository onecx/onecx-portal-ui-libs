/**
 * @vitest-environment jsdom
 */

import { cleanup, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { BehaviorSubject, firstValueFrom } from 'rxjs'
import { FakeTopic } from '@onecx/accelerator'
import { PermissionsTopic, UserProfileTopic, type UserProfile } from '@onecx/integration-interface'
import { UserProvider, useUserService, type UserProviderProps } from './userContext'

const profile = (locales: string[]): UserProfile => ({ userId: 'u', person: {}, settings: { locales } })

function renderUser(value?: UserProviderProps['value']) {
  const wrapper = ({ children }: { children: ReactNode }) => <UserProvider value={value}>{children}</UserProvider>
  return renderHook(() => useUserService(), { wrapper })
}

const renderWithPermissions = (permissions: string[]) => {
  const permissionsTopic$: PermissionsTopic = FakeTopic.create(permissions)
  return renderUser({ permissionsTopic$ })
}

const browserLanguages = (languages: string[]) => {
  vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue(languages)
  vi.spyOn(window.navigator, 'language', 'get').mockReturnValue(languages[0] ?? '')
}

afterEach(() => {
  vi.restoreAllMocks()
})

const nextMacrotask = () => new Promise((resolve) => setTimeout(resolve, 0))

const topics: (PermissionsTopic | UserProfileTopic)[] = []

afterEach(async () => {
  cleanup()
  // The provider destroys its own topics in the next macrotask.
  await nextMacrotask()
  topics.splice(0).forEach((topic) => topic.destroy())
})

const createTopics = () => {
  const permissions$ = new PermissionsTopic()
  const profile$ = new UserProfileTopic()
  topics.push(permissions$, profile$)
  return { permissions$, profile$ }
}

const trackInitialization = () => {
  const state = { initialized: false }
  const { result } = renderUser()
  const tracked = result.current.isInitialized.then(() => {
    state.initialized = true
  })
  return { state, result, tracked }
}

describe('UserProvider permissions', () => {
  it('given a supplied permissions topic, when rendered, then it is provided', () => {
    const permissionsTopic$: PermissionsTopic = FakeTopic.create<string[]>()

    expect(renderUser({ permissionsTopic$ }).result.current.permissionsTopic$).toBe(permissionsTopic$)
  })

  it('given no supplied topics, when rendered, then the user topics are provided', () => {
    const { result } = renderUser()

    expect(result.current.profile$).toBeInstanceOf(UserProfileTopic)
    expect(result.current.permissionsTopic$).toBeInstanceOf(PermissionsTopic)
  })

  it('given published permissions, when observed, then they are emitted', async () => {
    const { result } = renderWithPermissions(['a'])

    await expect(firstValueFrom(result.current.getPermissions())).resolves.toEqual(['a'])
  })
})

describe('UserProvider permission checks', () => {
  it.each([
    ['a', true],
    ['b', false],
    [['a', 'b'], false],
    [['a', 'c'], true],
  ])('given the permissions a and c, when %j is checked, then the result is %s', async (key, expected) => {
    const { result } = renderWithPermissions(['a', 'c'])

    await expect(result.current.hasPermission(key)).resolves.toBe(expected)
  })

  it.each([undefined, ''])('given no required permission (%j), when checked, then access is granted', async (key) => {
    const { result } = renderWithPermissions([])

    await expect(result.current.hasPermission(key)).resolves.toBe(true)
  })
})

describe('useUserService', () => {
  it('given no provider, when the hook is used, then it throws', () => {
    expect(() => renderHook(() => useUserService())).toThrow('useUserService must be used within a UserProvider')
  })
})

describe('UserProvider supplied values', () => {
  it('given a supplied profile topic, when rendered, then it is provided', () => {
    const profile$: UserProfileTopic = FakeTopic.create<UserProfile>()

    expect(renderUser({ profile$ }).result.current.profile$).toBe(profile$)
  })

  it('given a supplied language subject, when rendered, then it is provided with its value', () => {
    const lang$ = new BehaviorSubject('de')

    const { result } = renderUser({ lang$ })

    expect(result.current.lang$).toBe(lang$)
    expect(lang$.getValue()).toBe('de')
  })
})

describe('UserProvider browser and profile language', () => {
  it.each([
    [['fr-FR'], 'fr'],
    [[], 'en'],
  ])('given the browser languages %j and no profile, when rendered, then the language is %s', (languages, expected) => {
    browserLanguages(languages)
    const profile$: UserProfileTopic = FakeTopic.create<UserProfile>()

    const { result } = renderUser({ profile$ })

    expect(result.current.lang$.getValue()).toBe(expected)
  })

  it.each([
    [['de'], 'de'],
    [['de-DE'], 'de'],
    [[], 'it'],
  ])('given profile locales %j, when published, then the language is %s', async (locales, expected) => {
    browserLanguages(['it'])
    const profile$: UserProfileTopic = FakeTopic.create<UserProfile>()
    const { result } = renderUser({ profile$ })

    await profile$.publish(profile(locales))

    expect(result.current.lang$.getValue()).toBe(expected)
  })
})

describe('UserProvider language subscription', () => {
  it('given another language subject is supplied later, when rendered, then it follows the profile', () => {
    const profile$: UserProfileTopic = FakeTopic.create(profile(['de']))
    const value = { profile$, lang$: new BehaviorSubject('en') }
    const { result, rerender } = renderHook(() => useUserService(), {
      wrapper: ({ children }) => <UserProvider value={value}>{children}</UserProvider>,
    })

    value.lang$ = new BehaviorSubject('fr')
    rerender()

    expect(result.current.lang$).toBe(value.lang$)
    expect(value.lang$.getValue()).toBe('de')
  })

  it('given the provider was unmounted, when the profile changes, then the language stays', async () => {
    const profile$: UserProfileTopic = FakeTopic.create(profile(['de']))
    const lang$ = new BehaviorSubject('en')
    renderUser({ profile$, lang$ }).unmount()

    await profile$.publish(profile(['fr']))

    expect(lang$.getValue()).toBe('de')
  })
})

describe('UserProvider initialization', () => {
  it('given both topics get values, when awaited, then initialization resolves', async () => {
    const { permissions$, profile$ } = createTopics()
    const { state } = trackInitialization()

    await permissions$.publish([])
    await profile$.publish(profile(['de']))

    await vi.waitFor(() => expect(state.initialized).toBe(true))
  })

  it('given only permissions got a value, when checked, then initialization is still pending', async () => {
    const { permissions$ } = createTopics()
    const { state, result } = trackInitialization()

    await permissions$.publish(['a'])
    await result.current.hasPermission('a')
    await nextMacrotask()

    expect(state.initialized).toBe(false)
  })

  it('given only the profile got a value, when checked, then initialization is still pending', async () => {
    const { profile$ } = createTopics()
    const { state, result } = trackInitialization()

    await profile$.publish(profile(['de']))
    await vi.waitFor(() => expect(result.current.lang$.getValue()).toBe('de'))
    await nextMacrotask()

    expect(state.initialized).toBe(false)
  })
})
