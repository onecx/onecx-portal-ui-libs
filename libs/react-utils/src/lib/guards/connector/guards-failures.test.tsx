import { render } from '@testing-library/react'
import { MemoryRouter, useLocation, type Location } from 'react-router'
import type { SyncedNavigationGuard } from '@onecx/react-webcomponents'
import { GUARD_MODE } from '../model/guard-navigation.model'
import { GuardsConnector } from './guards-connector'
import { GuardsRegistry } from './guards-registry'
import { useCanDeactivate } from './use-synced-guards'

jest.mock('react-router', () => {
  const { TextDecoder, TextEncoder } = jest.requireActual('node:util')
  Object.assign(globalThis, { TextDecoder, TextEncoder })
  return jest.requireActual('react-router')
})

const mockWarn = jest.fn()
jest.mock('../utils/logger.utils', () => ({
  createLogger: () => ({ warn: (...args: unknown[]) => mockWarn(...args), debug: jest.fn(), error: jest.fn() }),
}))

const mockGather = jest.fn()
let mockAnswer: (request: { url: string }) => Promise<boolean>
jest.mock('@onecx/accelerator', () => ({
  ...jest.requireActual('@onecx/accelerator'),
  Gatherer: jest.fn().mockImplementation((_name, _version, answer) => {
    mockAnswer = answer
    return { gather: mockGather, destroy: jest.fn() }
  }),
}))

jest.mock('@onecx/integration-interface', () => ({
  EventsTopic: jest.fn(),
}))

let mockNavigationGuard: SyncedNavigationGuard
jest.mock('@onecx/react-webcomponents', () => ({
  useSyncedNavigation: () => ({
    registerNavigationGuard: (guard: SyncedNavigationGuard) => {
      mockNavigationGuard = guard
      return () => undefined
    },
    subscribeLocationChanges: () => () => undefined,
    toDeploymentRelativeUrl: (url: string) => url.replace('/shell', ''),
    toAbsoluteUrl: (url: string) => `/shell${url}`,
  }),
}))

const location = (pathname: string): Location => ({ pathname, search: '', hash: '', state: null, key: 'k' })
const from = location('/shell/app/a')
const to = location('/shell/app/b')

function GuardedPage({ guard }: Readonly<{ guard: () => boolean | Promise<boolean> }>) {
  useCanDeactivate(guard)
  return <output data-testid="location">{useLocation().pathname}</output>
}

function renderGuardedPage(guard: () => boolean | Promise<boolean>) {
  return render(
    <MemoryRouter initialEntries={[from.pathname]}>
      <GuardsConnector>
        <GuardedPage guard={guard} />
      </GuardsConnector>
    </MemoryRouter>
  )
}

function resetGuardFailureMocks() {
  jest.clearAllMocks()
  mockGather.mockResolvedValue([])
}

const testGivenAnUninitializedGathererDeniesAnOtherwise1 = async () => {
  const error = new Error('Gatherer is not initialized')
  mockGather.mockRejectedValue(error)
  renderGuardedPage(() => true)

  await expect(Promise.resolve(mockNavigationGuard({ action: 'push', from, to }))).resolves.toBe(false)
  expect(mockWarn).toHaveBeenCalledWith('Could not gather guard results of other apps, denying navigation:', error)
}

const testGivenASynchronousGatherFailureDeniesAn2 = async () => {
  const error = new Error('gather failed')
  mockGather.mockImplementation(() => {
    throw error
  })
  renderGuardedPage(() => true)

  await expect(Promise.resolve(mockNavigationGuard({ action: 'push', from, to }))).resolves.toBe(false)
  expect(mockWarn).toHaveBeenCalledWith('Could not gather guard results of other apps, denying navigation:', error)
}

const testGivenAGuardThatAnswersAnIncoming3 = async (_scenario: string, guard: () => boolean | Promise<boolean>) => {
  const view = renderGuardedPage(guard)

  await expect(mockAnswer({ url: '/app/b' })).resolves.toBe(false)
  expect(view.getByTestId('location').textContent).toBe(from.pathname)
  expect(mockGather).not.toHaveBeenCalled()
  expect(mockWarn).toHaveBeenCalledWith('Guard check failed, denying navigation:', expect.any(Error))
}

const testGivenAFailingActivationPathProviderDenies4 = async () => {
  const registry = new GuardsRegistry()
  const error = new Error('paths unavailable')
  registry.addCanActivate(
    () => {
      throw error
    },
    () => true
  )

  await expect(registry.canNavigate(GUARD_MODE.GUARD_CHECK, from, to)).resolves.toBe(false)
  expect(mockWarn).toHaveBeenCalledWith('Could not resolve canActivate paths, denying:', error)
}

const testGivenAnActivationRejectionAndARedirect5 = async () => {
  const registry = new GuardsRegistry()
  const error = new Error('guard failed')
  registry.addCanActivate(
    () => [to.pathname],
    () => Promise.reject(error)
  )
  registry.addCanActivate(
    () => [to.pathname],
    () => ({ redirectTo: '/shell/app/login' })
  )

  await expect(registry.canNavigateForCheck(from, to)).resolves.toBe(true)
  expect(mockWarn).toHaveBeenCalledWith('Guard check failed, denying navigation:', error)
}

const testGivenAFailingRoutePathProviderDenies6 = async () => {
  const registry = new GuardsRegistry()
  const error = new Error('route unavailable')
  registry.addRouteCanDeactivate(
    () => {
      throw error
    },
    () => true
  )

  await expect(registry.canNavigate(GUARD_MODE.GUARD_CHECK, from, to)).resolves.toBe(false)
  expect(mockWarn).toHaveBeenCalledWith('Guard check failed, denying navigation:', error)
}

describe('guard failures of own navigations', () => {
  beforeEach(resetGuardFailureMocks)

  it(
    'given an uninitialized gatherer, denies an otherwise allowed navigation and reports the failure',
    testGivenAnUninitializedGathererDeniesAnOtherwise1
  )

  it(
    'given a synchronous gather failure, denies an otherwise allowed navigation and reports it',
    testGivenASynchronousGatherFailureDeniesAn2
  )
})

describe('guard failures of incoming checks', () => {
  beforeEach(resetGuardFailureMocks)

  it.each<[string, () => boolean | Promise<boolean>]>([
    [
      'throws',
      () => {
        throw new Error('guard failed')
      },
    ],
    ['rejects', () => Promise.reject(new Error('guard failed'))],
  ])(
    'given a guard that %s, answers an incoming check negatively without navigating',
    testGivenAGuardThatAnswersAnIncoming3
  )

  it(
    'given a failing activation path provider, denies a check and reports it',
    testGivenAFailingActivationPathProviderDenies4
  )

  it(
    'given an activation rejection and a redirect, logs the rejection while allowing the redirect',
    testGivenAnActivationRejectionAndARedirect5
  )

  it('given a failing route path provider, denies a check and reports it', testGivenAFailingRoutePathProviderDenies6)
})
