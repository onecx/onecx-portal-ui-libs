import type { Location } from 'react-router'
import { GUARD_MODE } from '../model/guard-navigation.model'
import { GuardsRegistry } from './guards-registry'

// react-router needs TextEncoder, which jsdom does not provide; set it before the module loads.
jest.mock('react-router', () => {
  const { TextDecoder, TextEncoder } = jest.requireActual('node:util')
  Object.assign(globalThis, { TextDecoder, TextEncoder })
  return jest.requireActual('react-router')
})

const loc = (pathname: string): Location => ({ pathname, search: '', hash: '', state: null, key: pathname })

const from = loc('/shell/app/a')
const to = loc('/shell/app/orders/42')

const testAllowsANavigationWhenNoGuardIs1 = async () => {
  await expect(new GuardsRegistry().canNavigate(GUARD_MODE.NAVIGATION_REQUESTED, from, to)).resolves.toBe(true)
}

const testRunsCanDeactivateGuardsWithLocationNextLocationAnd2 = async () => {
  const registry = new GuardsRegistry()
  const guard = jest.fn(() => true)
  registry.addCanDeactivate(guard)

  await expect(registry.canNavigate(GUARD_MODE.GUARD_CHECK, from, to)).resolves.toBe(true)
  expect(guard).toHaveBeenCalledWith({ location: from, nextLocation: to, mode: GUARD_MODE.GUARD_CHECK })
}

const testDeniesTheNavigationWhenAnyGuardReturns3 = async () => {
  const registry = new GuardsRegistry()
  registry.addCanDeactivate(() => true)
  registry.addCanDeactivate(() => Promise.resolve(false))

  await expect(registry.canNavigate(GUARD_MODE.NAVIGATION_REQUESTED, from, to)).resolves.toBe(false)
}

const testRunsCanActivateGuardsOnlyWhenAPath4 = async () => {
  const registry = new GuardsRegistry()
  const matching = jest.fn(() => true)
  const other = jest.fn(() => true)
  registry.addCanActivate(() => ['/shell/app/customers/:id', '/shell/app/orders/:id'], matching)
  registry.addCanActivate(() => ['/shell/app/a'], other)

  await registry.canNavigate(GUARD_MODE.NAVIGATION_REQUESTED, from, to)

  expect(matching).toHaveBeenCalledWith({
    location: to,
    params: { id: '42' },
    mode: GUARD_MODE.NAVIGATION_REQUESTED,
  })
  expect(other).not.toHaveBeenCalled()
}

const testMatchesTheWholePathnameWithSplatPatterns5 = async () => {
  const registry = new GuardsRegistry()
  const exact = jest.fn(() => true)
  const splat = jest.fn(() => true)
  registry.addCanActivate(() => ['/shell/app/orders'], exact)
  registry.addCanActivate(() => ['/shell/app/orders/*'], splat)

  await registry.canActivate(GUARD_MODE.INITIAL_ROUTER_SYNC, to)

  expect(exact).not.toHaveBeenCalled()
  expect(splat).toHaveBeenCalledWith(expect.objectContaining({ params: { '*': '42' } }))
}

const testDeniesAnActivationWhenAMatchingCanActivate6 = async () => {
  const registry = new GuardsRegistry()
  registry.addCanActivate(
    () => ['/shell/app/orders/*'],
    () => false
  )

  await expect(registry.canActivate(GUARD_MODE.INITIAL_ROUTER_SYNC, to)).resolves.toBe(false)
  await expect(registry.canNavigate(GUARD_MODE.NAVIGATION_REQUESTED, from, to)).resolves.toBe(false)
}

const testGivenAThrowingPathResolverWhenActivation7 = async () => {
  const registry = new GuardsRegistry()
  const guard = jest.fn(() => true)
  registry.addCanActivate(() => {
    throw new Error('app base path is unavailable')
  }, guard)

  await expect(registry.canActivate(GUARD_MODE.INITIAL_ROUTER_SYNC, to)).resolves.toBe(false)
  await expect(registry.canNavigate(GUARD_MODE.GUARD_CHECK, from, to)).resolves.toBe(false)
  expect(guard).not.toHaveBeenCalled()
}

const testDoesNotRunCanDeactivateGuardsWhenOnly8 = async () => {
  const registry = new GuardsRegistry()
  const guard = jest.fn(() => false)
  registry.addCanDeactivate(guard)

  await expect(registry.canActivate(GUARD_MODE.INITIAL_ROUTER_SYNC, to)).resolves.toBe(true)
  expect(guard).not.toHaveBeenCalled()
}

const testReadsThePathsOnEveryRun9 = async () => {
  const registry = new GuardsRegistry()
  let paths = ['/shell/app/a']
  const guard = jest.fn(() => true)
  registry.addCanActivate(() => paths, guard)

  await registry.canActivate(GUARD_MODE.GUARD_CHECK, to)
  paths = ['/shell/app/orders/:id']
  await registry.canActivate(GUARD_MODE.GUARD_CHECK, to)

  expect(guard).toHaveBeenCalledTimes(1)
}

const testStopsRunningGuardsOnceTheyAreUnregistered10 = async () => {
  const registry = new GuardsRegistry()
  const deactivate = jest.fn(() => false)
  const activate = jest.fn(() => false)
  registry.addCanDeactivate(deactivate)()
  registry.addCanActivate(() => ['/shell/app/orders/*'], activate)()

  await expect(registry.canNavigate(GUARD_MODE.NAVIGATION_REQUESTED, from, to)).resolves.toBe(true)
  expect(deactivate).not.toHaveBeenCalled()
  expect(activate).not.toHaveBeenCalled()
}

const testDeniesANavigationWhenAGuardThrows11 = async () => {
  const registry = new GuardsRegistry()
  registry.addCanDeactivate(() => {
    throw new Error('broken')
  })

  await expect(registry.canNavigate(GUARD_MODE.NAVIGATION_REQUESTED, from, to)).resolves.toBe(false)
}

const testDeniesAnActivationWhenAGuardRejects12 = async () => {
  const registry = new GuardsRegistry()
  registry.addCanActivate(
    () => ['/shell/app/orders/*'],
    () => Promise.reject(new Error('broken'))
  )

  await expect(registry.canActivate(GUARD_MODE.NAVIGATION_REQUESTED, to)).resolves.toBe(false)
}

describe('GuardsRegistry', () => {
  it('allows a navigation when no guard is registered', testAllowsANavigationWhenNoGuardIs1)

  it(
    'runs canDeactivate guards with location, nextLocation and mode',
    testRunsCanDeactivateGuardsWithLocationNextLocationAnd2
  )

  it('denies the navigation when any guard returns or resolves false', testDeniesTheNavigationWhenAnyGuardReturns3)

  it(
    'runs canActivate guards only when a path matches the target, passing the params',
    testRunsCanActivateGuardsOnlyWhenAPath4
  )

  it(
    'matches the whole pathname, with splat patterns covering descendants',
    testMatchesTheWholePathnameWithSplatPatterns5
  )

  it(
    'denies an activation when a matching canActivate guard returns false',
    testDeniesAnActivationWhenAMatchingCanActivate6
  )

  it(
    'given a throwing path resolver, when activation is checked, then denies without rejecting',
    testGivenAThrowingPathResolverWhenActivation7
  )

  it('does not run canDeactivate guards when only activation is checked', testDoesNotRunCanDeactivateGuardsWhenOnly8)

  it('reads the paths on every run', testReadsThePathsOnEveryRun9)

  it('stops running guards once they are unregistered', testStopsRunningGuardsOnceTheyAreUnregistered10)

  it('denies a navigation when a guard throws', testDeniesANavigationWhenAGuardThrows11)

  it('denies an activation when a guard rejects', testDeniesAnActivationWhenAGuardRejects12)

  it('denies an activation when a guard returns neither a boolean nor a redirect', async () => {
    const registry = new GuardsRegistry()
    registry.addCanActivate(
      () => ['/shell/app/orders/:id'],
      () => undefined as never
    )

    await expect(registry.canActivate(GUARD_MODE.NAVIGATION_REQUESTED, to)).resolves.toBe(false)
  })
})
