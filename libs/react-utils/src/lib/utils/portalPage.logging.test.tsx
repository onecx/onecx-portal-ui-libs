import debug from 'debug'
import { render, waitFor } from '@testing-library/react'
import { destroyPageTopics, portalProviders } from './portalPage.spec-setup'

const namespaces = debug.disable()

// Loaded inside the tests so that a module that cannot create its logger fails them.
const loadPortalPage = async () => (await import('./portalPage')).PortalPage

function capturePortal(): void {
  window.history.pushState({}, '', '/portal')
  debug.enable('@onecx/react-utils:PortalPage:warn')
  vi.spyOn(debug, 'log').mockImplementation(() => undefined)
}

function releasePortal(): void {
  vi.restoreAllMocks()
  debug.enable(namespaces)
  window.history.pushState({}, '', '/')
  destroyPageTopics()
}

describe('PortalPage warnings', () => {
  beforeEach(capturePortal)
  afterEach(releasePortal)

  it('given no helpArticleId, when the page renders, then a warning asks to set one', async () => {
    const PortalPage = await loadPortalPage()

    render(<PortalPage>Content</PortalPage>, portalProviders())

    expect(debug.log).toHaveBeenCalledWith(
      expect.stringContaining(
        "Portal Page on url /portal does not have 'helpArticleId' set. Set to some unique string in order to support help management feature."
      )
    )
  })
})

describe('PortalPage failing permission check', () => {
  beforeEach(capturePortal)
  afterEach(releasePortal)

  it('given a helpArticleId, when the permission check fails, then the failure is the only warning', async () => {
    const PortalPage = await loadPortalPage()
    const { wrapper } = portalProviders(() => Promise.reject(new Error('fail')))

    render(
      <PortalPage helpArticleId="help" permission="admin">
        Content
      </PortalPage>,
      { wrapper }
    )

    await waitFor(() =>
      expect(vi.mocked(debug.log).mock.calls).toEqual([
        [
          expect.stringContaining('Failed to resolve permission for PortalPage'),
          expect.objectContaining({ message: 'fail' }),
        ],
      ])
    )
  })
})
