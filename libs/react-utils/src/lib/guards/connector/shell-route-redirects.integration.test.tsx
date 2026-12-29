import { act, screen, waitFor } from '@testing-library/react'
import {
  base,
  checkOtherApp,
  initial,
  mockListeners,
  renderApp,
  rescue,
  resetApp,
} from '../../../../test-support/redirect-test-support'
import type { SyncedActivateContext } from './guards-registry'

const testGivenALazyRoutePolicyRedirectsA1 = async () => {
  const guard = jest.fn(({ mode }: SyncedActivateContext) => (mode === 'routerSync' ? { redirectTo: rescue } : true))
  renderApp([
    {
      basename: base,
      routes: [{ path: 'private/:id', lazy: async () => ({ handle: { onecx: { canActivate: guard } } }) }],
    },
  ])
  await screen.findByTestId('page')

  act(() => {
    window.history.pushState({}, '', `${initial}/42`)
    mockListeners[0]({ url: 'sample-app/private/42', isFirst: false })
  })

  await waitFor(() => expect(screen.getByTestId('page')).toHaveTextContent(rescue))
  expect(guard).toHaveBeenCalledWith(
    expect.objectContaining({
      params: { id: '42' },
      route: expect.objectContaining({ match: expect.objectContaining({ params: { id: '42' } }) }),
    })
  )
}

const testGivenAFailedLazyPolicyAndAnother2 = async () => {
  const lazy = jest.fn(() => Promise.reject(new Error('lazy route failed')))
  renderApp([
    { basename: base, routes: [{ path: 'private/:id', lazy }] },
    { path: `${initial}/:id`, guard: () => ({ redirectTo: rescue }) },
  ])
  await screen.findByTestId('page')
  await expect(checkOtherApp('/sample-app/private/42')).resolves.toBe(false)
  lazy.mockClear()

  act(() => {
    window.history.pushState({}, '', `${initial}/42`)
    mockListeners[0]({ url: 'sample-app/private/42', isFirst: false })
  })

  await waitFor(() => expect(lazy).toHaveBeenCalled())
  expect(screen.getByTestId('page')).toHaveTextContent(initial)
  expect(window.location.pathname).toBe(`${initial}/42`)
}

const testGivenAnInvalidRegistrationPathAndAnother3 = async () => {
  let invalid = false
  const path = jest.fn(() => {
    if (invalid) throw new Error('path failed')
    return initial
  })
  renderApp([
    { path, guard: () => true },
    { path: `${initial}/:id`, guard: () => ({ redirectTo: rescue }) },
  ])
  await screen.findByTestId('page')
  invalid = true
  await expect(checkOtherApp('/sample-app/private/42')).resolves.toBe(false)
  path.mockClear()

  act(() => {
    window.history.pushState({}, '', `${initial}/42`)
    mockListeners[0]({ url: 'sample-app/private/42', isFirst: false })
  })
  await waitFor(() => expect(path).toHaveBeenCalled())
  expect(screen.getByTestId('page')).toHaveTextContent(initial)
  expect(window.location.pathname).toBe(`${initial}/42`)
}

describe('Shell route-tree redirects', () => {
  beforeEach(resetApp)

  it(
    'given a lazy route policy, redirects a Shell target with matched route metadata',
    testGivenALazyRoutePolicyRedirectsA1
  )

  it(
    'given a failed lazy policy and another redirect, keeps the Shell target hidden',
    testGivenAFailedLazyPolicyAndAnother2
  )

  it(
    'given an invalid registration path and another redirect, denies the check and keeps the Shell target hidden',
    testGivenAnInvalidRegistrationPathAndAnother3
  )
})
