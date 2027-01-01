import { render, waitFor } from '@testing-library/react'
import { destroyPageTopics, portalProviders } from './portalPage.spec-setup'
import { PortalPage } from './portalPage'

function openPortal(): void {
  window.history.pushState({}, '', '/portal')
}

function leavePortal(): void {
  window.history.pushState({}, '', '/')
  destroyPageTopics()
}

describe('PortalPage published values', () => {
  beforeEach(openPortal)
  afterEach(leavePortal)

  it('given only children, when the page renders, then the path is published with empty values', async () => {
    const { wrapper, published } = portalProviders()

    render(<PortalPage>Content</PortalPage>, { wrapper })

    await waitFor(() =>
      expect(published.at(-1)).toStrictEqual({
        path: '/portal',
        helpArticleId: '',
        permission: '',
        pageName: '',
        applicationId: '',
      })
    )
  })
})

describe('PortalPage published details', () => {
  beforeEach(openPortal)
  afterEach(leavePortal)

  it('given page details, when the page renders, then they are published', async () => {
    const { wrapper, published } = portalProviders()

    render(
      <PortalPage helpArticleId="help" pageName="Name" applicationId="app" permission={['read', 'write']}>
        Content
      </PortalPage>,
      { wrapper }
    )

    await waitFor(() =>
      expect(published.at(-1)).toStrictEqual({
        path: '/portal',
        helpArticleId: 'help',
        permission: 'read,write',
        pageName: 'Name',
        applicationId: 'app',
      })
    )
  })
})

describe('PortalPage published permission', () => {
  beforeEach(openPortal)
  afterEach(leavePortal)

  it('given a single permission, when the page renders, then it is published as it is', async () => {
    const { wrapper, published } = portalProviders()

    render(<PortalPage permission="read">Content</PortalPage>, { wrapper })

    await waitFor(() => expect(published.at(-1)).toMatchObject({ permission: 'read' }))
  })
})

describe('PortalPage republishing', () => {
  beforeEach(openPortal)
  afterEach(leavePortal)

  it('given a changed page name, when the page re-renders, then the new name is published', async () => {
    const { wrapper, published } = portalProviders()
    const { rerender } = render(<PortalPage pageName="Old">Content</PortalPage>, { wrapper })

    rerender(<PortalPage pageName="New">Content</PortalPage>)

    await waitFor(() => expect(published.at(-1)).toMatchObject({ pageName: 'New' }))
  })
})
