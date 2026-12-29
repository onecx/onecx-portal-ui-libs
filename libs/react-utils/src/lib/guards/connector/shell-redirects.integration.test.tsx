import { screen, waitFor } from '@testing-library/react'
import {
  base,
  checkOtherApp,
  denyLeaving,
  denySyncLeaving,
  follow,
  renderApp,
  resetShellRedirects,
} from '../../../../test-support/shell-redirect-support'

const testGivenAnActivationRedirectAllowsABoolean1 = async () => {
  renderApp([{ path: `${base}/private`, guard: () => ({ redirectTo: `${base}/login?from=private#top` }) }])
  await screen.findByText(base)
  expect(await checkOtherApp('/sample-app/private')).toBe(true)
  expect(window.location.pathname).toBe(base)
  expect(screen.getByTestId('location').textContent).toBe(base)

  follow(`${base}/private`)
  await waitFor(() => expect(screen.getByTestId('location').textContent).toBe(`${base}/login?from=private#top`))
  expect(`${window.location.pathname}${window.location.search}${window.location.hash}`).toBe(
    `${base}/login?from=private#top`
  )
}

const testGivenADeactivationVetoAndAnActivation2 = async () => {
  renderApp([{ path: `${base}/private`, guard: () => ({ redirectTo: `${base}/login` }) }])
  await screen.findByText(base)
  denyLeaving()
  expect(await checkOtherApp('/sample-app/private')).toBe(false)
  expect(window.location.pathname).toBe(base)
}

const testGivenAnActivationDenialAndRedirectAllows3 = async () => {
  renderApp([
    { path: `${base}/private`, guard: () => false },
    { path: `${base}/private`, guard: () => ({ redirectTo: `${base}/login` }) },
  ])
  await screen.findByText(base)
  expect(await checkOtherApp('/sample-app/private')).toBe(true)
  follow(`${base}/private`)
  await waitFor(() => expect(screen.getByTestId('location').textContent).toBe(`${base}/login`))
}

const testGivenFalseGuardsFollowsTheShellLocation4 = async () => {
  renderApp([{ path: `${base}/private`, guard: () => false }])
  await screen.findByText(base)
  expect(await checkOtherApp('/sample-app/private')).toBe(false)
  denyLeaving()
  follow(`${base}/private`)
  await waitFor(() => expect(screen.getByTestId('location').textContent).toBe(`${base}/private`))
  expect(window.location.pathname).toBe(`${base}/private`)
}

const testGivenASyncOnlyDeactivationDenialStill5 = async () => {
  renderApp([{ path: `${base}/private`, guard: () => ({ redirectTo: `${base}/login` }) }])
  await screen.findByText(base)
  denySyncLeaving()
  follow(`${base}/private`)
  await waitFor(() => expect(screen.getByTestId('location').textContent).toBe(`${base}/login`))
}

const testGivenASelfRedirectLeavesTheShell6 = async () => {
  const guard = jest.fn(() => ({ redirectTo: `${base}/private` }))
  renderApp([{ path: `${base}/private`, guard }])
  await screen.findByText(base)
  const replace = jest.spyOn(window.history, 'replaceState')
  follow(`${base}/private`)
  await waitFor(() => expect(guard).toHaveBeenCalled())
  expect(screen.getByTestId('location').textContent).toBe(base)
  expect(replace).not.toHaveBeenCalled()
  replace.mockRestore()
}

const testGivenARedirectCycleLeavesTheShell7 = async () => {
  const loginGuard = jest.fn(() => ({ redirectTo: `${base}/private` }))
  renderApp([
    { path: `${base}/private`, guard: () => ({ redirectTo: `${base}/login` }) },
    { path: `${base}/login`, guard: loginGuard },
  ])
  await screen.findByText(base)
  const replace = jest.spyOn(window.history, 'replaceState')
  follow(`${base}/private`)
  await waitFor(() => expect(loginGuard).toHaveBeenCalled())
  expect(screen.getByTestId('location').textContent).toBe(base)
  expect(replace).not.toHaveBeenCalled()
  replace.mockRestore()
}

describe('cross-app checks with activation redirects', () => {
  beforeEach(resetShellRedirects)

  it(
    'given an activation redirect, allows a boolean check without navigation and follows it on Shell sync',
    testGivenAnActivationRedirectAllowsABoolean1
  )

  it(
    'given a deactivation veto and an activation redirect, denies the cross-app check',
    testGivenADeactivationVetoAndAnActivation2
  )

  it(
    'given an activation denial and redirect, allows the check and applies the redirect',
    testGivenAnActivationDenialAndRedirectAllows3
  )

  it('given false guards, follows the Shell location without undoing it', testGivenFalseGuardsFollowsTheShellLocation4)
})

describe('Shell redirects of the current check', () => {
  beforeEach(resetShellRedirects)

  it(
    'given a sync-only deactivation denial, still applies the activation redirect',
    testGivenASyncOnlyDeactivationDenialStill5
  )

  it('given a self-redirect, leaves the Shell location without replacing it', testGivenASelfRedirectLeavesTheShell6)

  it(
    'given a redirect cycle, leaves the Shell location without repeated writes',
    testGivenARedirectCycleLeavesTheShell7
  )
})
