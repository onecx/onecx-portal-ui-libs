import type { Location, RouteObject } from 'react-router'
import { GUARD_MODE } from '../model/guard-navigation.model'
import { GuardsRegistry } from './guards-registry'
import { RouteActivationResolver } from './route-activation.model'

jest.mock('react-router', () => {
  const { TextDecoder, TextEncoder } = jest.requireActual<typeof import('node:util')>('node:util')
  Object.assign(globalThis, { TextDecoder, TextEncoder })
  return jest.requireActual('react-router')
})

const location = (pathname: string): Location => ({ pathname, search: '', hash: '', state: null, key: 'target' })

function registryFor(routes: RouteObject[]): GuardsRegistry {
  const registry = new GuardsRegistry()
  registry.addRouteActivation({ routes, basename: '/app' }, () => undefined)
  return registry
}

describe('route activation at matching boundaries', () => {
  it('given a guarded parent and index route, when their shared URL is checked, then the parent can deny', async () => {
    const parent = jest.fn(() => false)
    const children = jest.fn(() => true)
    const index = jest.fn(() => true)
    const registry = registryFor([
      {
        path: 'teams/:team',
        handle: { onecx: { canActivate: parent, canActivateChild: children } },
        children: [{ index: true, handle: { onecx: { canActivate: index } } }],
      },
    ])

    await expect(registry.canActivate(GUARD_MODE.GUARD_CHECK, location('/app/teams/7'))).resolves.toBe(false)
    expect(parent).toHaveBeenCalledWith(expect.objectContaining({ params: { team: '7' } }))
    expect(children).toHaveBeenCalled()
    expect(index).toHaveBeenCalled()
  })

  it('given a guarded parent and pathless child, when their shared URL is checked, then both policies run', async () => {
    const parent = jest.fn(() => false)
    const child = jest.fn(() => true)
    const registry = registryFor([
      {
        path: 'teams/:team',
        handle: { onecx: { canActivate: parent } },
        children: [{ handle: { onecx: { canActivate: child } }, children: [{ index: true }] }],
      },
    ])

    await expect(registry.canActivate(GUARD_MODE.NAVIGATION_REQUESTED, location('/app/teams/7'))).resolves.toBe(false)
    expect(parent).toHaveBeenCalled()
    expect(child).toHaveBeenCalled()
  })

  it('given a splat parent, when its descendant is checked, then its child policy can deny', async () => {
    const guard = jest.fn(async () => false)
    const own = jest.fn(() => true)
    const registry = registryFor([
      { path: 'teams/*', handle: { onecx: { canActivate: own, canActivateChild: guard } } },
    ])

    await expect(registry.canActivate(GUARD_MODE.GUARD_CHECK, location('/app/teams/7/orders'))).resolves.toBe(false)
    expect(guard).toHaveBeenCalledWith(expect.objectContaining({ params: { '*': '7/orders' } }))
    expect(own).toHaveBeenCalled()
  })

  it('given a splat parent, when its own URL is checked, then its child policy does not run', async () => {
    const guard = jest.fn(() => false)
    const registry = registryFor([{ path: 'teams/*', handle: { onecx: { canActivateChild: guard } } }])

    await expect(registry.canActivate(GUARD_MODE.GUARD_CHECK, location('/app/teams/'))).resolves.toBe(true)
    expect(guard).not.toHaveBeenCalled()
  })
})

const testGivenALazyDestinationPolicyWhenRepeatedly1 = async () => {
  const guard = jest.fn(() => false)
  const lazy = jest.fn(async () => ({ handle: { onecx: { canActivate: guard }, title: 'Order' } }))
  const registry = registryFor([{ path: 'orders/:id', lazy }])

  await expect(registry.canActivate(GUARD_MODE.GUARD_CHECK, location('/app/orders/42'))).resolves.toBe(false)
  await expect(registry.canActivate(GUARD_MODE.NAVIGATION_REQUESTED, location('/app/orders/42'))).resolves.toBe(false)
  expect(guard).toHaveBeenCalledTimes(2)
  expect(guard).toHaveBeenCalledWith(
    expect.objectContaining({
      route: expect.objectContaining({
        match: expect.objectContaining({
          route: expect.objectContaining({ handle: expect.objectContaining({ title: 'Order' }) }),
        }),
      }),
    })
  )
  expect(lazy).toHaveBeenCalledTimes(1)
}

const testGivenAnEagerHandleAndAConflicting2 = async () => {
  const guard = jest.fn(async () => false)
  const lazy = jest.fn(async () => ({ handle: { onecx: { canActivate: () => true } } }))
  const registry = registryFor([{ path: 'orders/:id', handle: { onecx: { canActivate: guard } }, lazy }])

  await expect(registry.canActivate(GUARD_MODE.GUARD_CHECK, location('/app/orders/42'))).resolves.toBe(false)
  expect(guard).toHaveBeenCalledWith(expect.objectContaining({ params: { id: '42' } }))
  expect(lazy).not.toHaveBeenCalled()
}

const testGivenAnUnguardedLazyRouteWhenChecked3 = async () => {
  const lazy = jest.fn(async () => ({ Component: () => null }))
  const registry = registryFor([{ path: 'orders/:id', lazy }])

  await expect(registry.canActivate(GUARD_MODE.GUARD_CHECK, location('/app/orders/42'))).resolves.toBe(true)
  expect(lazy).toHaveBeenCalledTimes(1)
}

const testGivenAnUndeclaredLazyRouteWhenAn4 = async () => {
  const registry = registryFor([
    { path: 'orders/:id', lazy: async () => ({ Component: () => null }) },
    { path: 'home' },
  ])

  await expect(registry.canActivate(GUARD_MODE.GUARD_CHECK, location('/app/home'))).resolves.toBe(true)
}

const testGivenAnInvalidEagerPolicyWhenIts5 = async () => {
  const registry = registryFor([{ path: 'orders/:id', handle: { onecx: { canActivate: 'invalid' } } }])

  await expect(registry.canActivate(GUARD_MODE.GUARD_CHECK, location('/app/orders/42'))).resolves.toBe(false)
}

const testGivenALazyModuleThatFailsTo6 = async () => {
  const lazy = jest
    .fn()
    .mockRejectedValueOnce(new Error('loading failed'))
    .mockResolvedValueOnce({ Component: () => null })
  const registry = registryFor([{ path: 'orders/:id', lazy }])

  await expect(registry.canActivate(GUARD_MODE.GUARD_CHECK, location('/app/orders/42'))).resolves.toBe(false)
  await expect(registry.canActivate(GUARD_MODE.GUARD_CHECK, location('/app/orders/42'))).resolves.toBe(true)
  expect(lazy).toHaveBeenCalledTimes(2)
}

const testGivenAnObjectStyleLazyHandleWhen7 = async () => {
  const guard = jest.fn(() => false)
  const handle = jest.fn(async () => ({ onecx: { canActivate: guard } }))
  const Component = jest.fn(async () => () => null)
  const registry = registryFor([{ path: 'orders/:id', lazy: { handle, Component } }])

  await expect(registry.canActivate(GUARD_MODE.GUARD_CHECK, location('/app/orders/42'))).resolves.toBe(false)
  expect(guard).toHaveBeenCalled()
  expect(handle).toHaveBeenCalledTimes(1)
  expect(Component).not.toHaveBeenCalled()
}

const testGivenConcurrentChecksOfALazyDestination8 = async () => {
  const guard = jest.fn(() => true)
  const lazy = jest.fn(async () => ({ handle: { onecx: { canActivate: guard } } }))
  const registry = registryFor([{ path: 'orders/:id', lazy }])
  const target = location('/app/orders/42')

  await expect(
    Promise.all([
      registry.canActivate(GUARD_MODE.GUARD_CHECK, target),
      registry.canActivate(GUARD_MODE.GUARD_CHECK, target),
    ])
  ).resolves.toEqual([true, true])
  expect(lazy).toHaveBeenCalledTimes(1)
  expect(guard).toHaveBeenCalledTimes(2)
}

describe('lazy route activation policies', () => {
  it(
    'given a lazy destination policy, when repeatedly checked, then it resolves metadata and reruns the policy',
    testGivenALazyDestinationPolicyWhenRepeatedly1
  )

  it(
    'given an eager handle and a conflicting lazy handle, when checked, then the eager policy decides',
    testGivenAnEagerHandleAndAConflicting2
  )

  it(
    'given an unguarded lazy route, when checked, then it allows after loading its metadata',
    testGivenAnUnguardedLazyRouteWhenChecked3
  )

  it(
    'given an undeclared lazy route, when an unrelated route is checked, then it does not affect the result',
    testGivenAnUndeclaredLazyRouteWhenAn4
  )

  it('given an invalid eager policy, when its route is checked, then it denies', testGivenAnInvalidEagerPolicyWhenIts5)

  it(
    'given a lazy module that fails to load, when checked again, then it retries instead of silently allowing',
    testGivenALazyModuleThatFailsTo6
  )

  it(
    'given an object-style lazy handle, when checked, then it resolves only the handle and runs its policy',
    testGivenAnObjectStyleLazyHandleWhen7
  )

  it(
    'given concurrent checks of a lazy destination, when its handle loads, then each check runs its policy',
    testGivenConcurrentChecksOfALazyDestination8
  )
})

describe('route activation policy declarations', () => {
  const target = { location: location('/app/teams/7'), mode: GUARD_MODE.GUARD_CHECK }

  it.each([
    ['a string', 'canActivate'],
    ['null', null],
    ['an array', []],
  ])('given onecx declared as %s, when resolved, then the declaration is rejected', async (_label, onecx) => {
    const routes: RouteObject[] = [{ path: 'teams/:team', handle: { onecx } }]

    await expect(
      new RouteActivationResolver().resolve({ routes, basename: '/app' }, undefined, target)
    ).rejects.toThrow('Invalid route activation policy declaration.')
  })
})
