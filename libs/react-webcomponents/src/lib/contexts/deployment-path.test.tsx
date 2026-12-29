import { act, screen, waitFor } from '@testing-library/react'
import {
  base,
  follow,
  mfe,
  mount,
  mountWithControls,
  mockPublished,
  resetScopingFixture,
} from '../../../test-support/synced-location-scoping.fixture'
import { NavigationProbe } from '../../../test-support/browser-traversal.fixture'
import { sharedAccelerator } from '../../../test-support/router-module-mocks'
import type { SyncedNavigationGuard } from './syncedNavigation'

const defaultDeploymentPath = sharedAccelerator.deploymentPath

describe('routing with a deployment path without a trailing slash', () => {
  beforeEach(() => {
    resetScopingFixture()
    sharedAccelerator.deploymentPath = '/app'
  })
  afterEach(() => {
    sharedAccelerator.deploymentPath = defaultDeploymentPath
    jest.useRealTimers()
  })

  it('given a deployment path without a trailing slash, when the app resolves, then it follows its own URLs', () => {
    const currentMfe$ = mount('app')
    act(() => currentMfe$.next(mfe))
    follow(`${base}/page`)

    expect(screen.getByText(`${base}/page`)).toBeTruthy()
  })
})

describe('traversal redirects of a remote at the root deployment path', () => {
  const redirectingTraversal: SyncedNavigationGuard = ({ action }) =>
    action === 'pop' ? { redirectTo: '/elsewhere' } : true

  beforeEach(() => {
    resetScopingFixture()
    sharedAccelerator.deploymentPath = '/'
  })
  afterEach(() => {
    sharedAccelerator.deploymentPath = defaultDeploymentPath
    jest.useRealTimers()
  })

  it('given a remote without an app base, when a traversal guard redirects, then the redirect is applied', async () => {
    mountWithControls('remote', <NavigationProbe guard={redirectingTraversal} />)
    await screen.findByTestId('page')
    act(() => {
      window.history.replaceState(null, '', '/list')
      window.dispatchEvent(new PopStateEvent('popstate'))
    })

    await waitFor(() => expect(window.location.pathname).toBe('/elsewhere'))
    expect(mockPublished).toEqual([])
  })
})
