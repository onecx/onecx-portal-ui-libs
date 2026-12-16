import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import {
  base,
  follow,
  pendingGuard,
  renderApp,
  renderRemote,
  resetShellRedirects,
} from '../../../../test-support/shell-redirect-support'
import type { SyncedActivateContext } from './guards-registry'

const testGivenAPendingShellGuardIgnoresIts8 = async () => {
  let finish: (result: { redirectTo: string }) => void = () => undefined
  const guard = jest.fn(({ mode }: SyncedActivateContext) =>
    mode === 'routerSync'
      ? new Promise<{ redirectTo: string }>((resolve) => {
          finish = resolve
        })
      : true
  )
  renderApp([{ path: `${base}/private`, guard }])
  await screen.findByText(base)
  follow(`${base}/private`)
  await waitFor(() => expect(guard).toHaveBeenCalled())
  expect(screen.getByTestId('location').textContent).toBe(base)
  follow(`${base}/other`)
  await waitFor(() => expect(screen.getByTestId('location').textContent).toBe(`${base}/other`))
  await act(async () => {
    finish({ redirectTo: `${base}/login` })
  })
  expect(window.location.pathname).toBe(`${base}/other`)
}

const testGivenAPendingShellCheckANewer9 = async () => {
  const { guard: shellGuard, finish: finishShell } = pendingGuard<{ redirectTo: string }>()
  const { guard: ownGuard, finish: finishOwn } = pendingGuard<boolean>()
  renderApp([
    { path: `${base}/private`, guard: shellGuard },
    { path: `${base}/other`, guard: ownGuard },
  ])
  await screen.findByText(base)
  follow(`${base}/private`)
  await waitFor(() => expect(shellGuard).toHaveBeenCalled())
  fireEvent.click(screen.getByText('Other'))
  await waitFor(() => expect(ownGuard).toHaveBeenCalled())
  await act(async () => {
    finishShell({ redirectTo: `${base}/login` })
  })
  expect(screen.getByTestId('location').textContent).toBe(base)
  await act(async () => {
    finishOwn(true)
  })
  await waitFor(() => expect(screen.getByTestId('location').textContent).toBe(`${base}/other`))
}

const testGivenARemoteRedirectsAShellTarget10 = async () => {
  renderRemote([{ path: `${base}/private`, guard: () => ({ redirectTo: `${base}/login` }) }])
  await screen.findByText(base)
  follow(`${base}/private`)
  await waitFor(() => expect(screen.getByTestId('location').textContent).toBe(`${base}/login`))
}

const testGivenARemoteRedirectOutsideTheDeployment11 = async () => {
  const guard = jest.fn(() => ({ redirectTo: '/outside/login' }))
  renderRemote([{ path: `${base}/private`, guard }])
  await screen.findByText(base)
  follow(`${base}/private`)
  await waitFor(() => expect(guard).toHaveBeenCalled())
  expect(screen.getByTestId('location').textContent).toBe(base)
}

const testGivenADeniedRedirectDestinationNeverRenders12 = async () => {
  const deny = jest.fn(() => false)
  renderApp([
    { path: `${base}/private`, guard: () => ({ redirectTo: `${base}/login` }) },
    { path: `${base}/login`, guard: deny },
  ])
  await screen.findByText(base)
  follow(`${base}/private`)
  await waitFor(() => expect(deny).toHaveBeenCalled())
  expect(screen.getByTestId('location').textContent).toBe(base)
}

const testGivenAnActivationCheckRejectsWithoutA13 = async () => {
  const guard = jest.fn(() => Promise.reject(new Error('guard failed')))
  renderApp([{ path: `${base}/private`, guard }])
  await screen.findByText(base)
  follow(`${base}/private`)
  await waitFor(() => expect(screen.getByTestId('location').textContent).toBe(`${base}/private`))
}

describe('Shell redirects of superseded checks', () => {
  beforeEach(resetShellRedirects)

  it(
    'given a pending Shell guard, ignores its redirect after a newer Shell location',
    testGivenAPendingShellGuardIgnoresIts8
  )

  it(
    'given a pending Shell check, a newer guarded own request is not cancelled by its redirect',
    testGivenAPendingShellCheckANewer9
  )
})

describe('Shell redirects of remotes and failing destinations', () => {
  beforeEach(resetShellRedirects)

  it('given a remote, redirects a Shell target within the deployment path', testGivenARemoteRedirectsAShellTarget10)

  it(
    'given a remote redirect outside the deployment, keeps the old page',
    testGivenARemoteRedirectOutsideTheDeployment11
  )

  it(
    'given a denied redirect destination, never renders the Shell target',
    testGivenADeniedRedirectDestinationNeverRenders12
  )

  it(
    'given an activation check rejects without a redirect, follows the Shell target',
    testGivenAnActivationCheckRejectsWithoutA13
  )
})
