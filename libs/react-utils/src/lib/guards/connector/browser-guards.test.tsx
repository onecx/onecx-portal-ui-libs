import { render } from '@testing-library/react'
import { Suspense } from 'react'
import { MemoryRouter, type Location } from 'react-router'
import type { SyncedNavigationGuard } from '@onecx/react-webcomponents'
import { GUARD_MODE } from '../model/guard-navigation.model'
import { GuardsConnector } from './guards-connector'
import { useCanActivate, useCanDeactivate, useCanDeactivateRoute } from './use-synced-guards'

jest.mock('react-router', () => {
  const { TextDecoder, TextEncoder } = jest.requireActual('node:util')
  Object.assign(globalThis, { TextDecoder, TextEncoder })
  return jest.requireActual('react-router')
})

const mockGather = jest.fn()
jest.mock('@onecx/accelerator', () => ({
  ...jest.requireActual('@onecx/accelerator'),
  Gatherer: jest.fn().mockImplementation(() => ({ gather: mockGather, destroy: jest.fn() })),
}))

let navigationGuard: SyncedNavigationGuard | undefined
jest.mock('@onecx/react-webcomponents', () => ({
  useSyncedNavigation: () => ({
    registerNavigationGuard: (guard: SyncedNavigationGuard) => {
      navigationGuard = guard
      return () => {
        navigationGuard = undefined
      }
    },
    subscribeLocationChanges: () => () => undefined,
    toDeploymentRelativeUrl: (url: string) => url,
    toAbsoluteUrl: (url: string) => url,
  }),
}))

const loc = (pathname: string): Location => ({ pathname, search: '', hash: '', state: null, key: 'default' })

it('given browser traversal, asks local activation and deactivation guards without duplicate gathering', async () => {
  const deactivate = jest.fn(() => true)
  const activate = jest.fn(async () => false)
  function Guards() {
    useCanDeactivate(deactivate)
    useCanActivate('/target', activate)
    return null
  }
  render(
    <MemoryRouter>
      <GuardsConnector>
        <Guards />
      </GuardsConnector>
    </MemoryRouter>
  )
  const from = loc('/current')
  const to = loc('/target')

  const result = await navigationGuard?.({ action: 'pop', from, to })

  expect(result).toBe(false)
  expect(deactivate).toHaveBeenCalledWith({ location: from, nextLocation: to, mode: GUARD_MODE.NAVIGATION_REQUESTED })
  expect(activate).toHaveBeenCalledWith({ location: to, params: {}, mode: GUARD_MODE.NAVIGATION_REQUESTED })
  expect(mockGather).not.toHaveBeenCalled()
})

it('given a dirty page, its deactivation guard can reject a browser traversal', async () => {
  function DirtyPage() {
    useCanDeactivate(() => false)
    return null
  }
  render(
    <MemoryRouter>
      <GuardsConnector>
        <DirtyPage />
      </GuardsConnector>
    </MemoryRouter>
  )

  const result = await navigationGuard?.({ action: 'pop', from: loc('/current'), to: loc('/other') })

  expect(result).toBe(false)
})

it('given a route guard, allows traversal within its route but denies leaving it', async () => {
  function Project() {
    useCanDeactivateRoute('/projects/:id', () => false)
    return null
  }
  render(
    <MemoryRouter>
      <GuardsConnector>
        <Project />
      </GuardsConnector>
    </MemoryRouter>
  )

  const from = loc('/projects/1/edit')
  await expect(navigationGuard?.({ action: 'pop', from, to: loc('/projects/1/details') })).resolves.toBe(true)
  await expect(navigationGuard?.({ action: 'pop', from, to: loc('/projects/2/details') })).resolves.toBe(false)
})

it('given a suspended destination, a static guard still rejects browser traversal', async () => {
  const pending = new Promise<never>(() => undefined)
  function Suspended(): never {
    throw pending
  }
  render(
    <MemoryRouter>
      <GuardsConnector canActivateGuards={[{ path: '/target', guard: () => false }]}>
        <Suspense fallback={null}>
          <Suspended />
        </Suspense>
      </GuardsConnector>
    </MemoryRouter>
  )

  await expect(navigationGuard?.({ action: 'pop', from: loc('/current'), to: loc('/target') })).resolves.toBe(false)
})
