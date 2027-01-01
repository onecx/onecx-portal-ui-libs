import { act, render, screen } from '@testing-library/react'
import type { UserContextValue } from '@onecx/react-integration-interface'
import { destroyPageTopics, portalProviders } from './portalPage.spec-setup'
import { PortalPage } from './portalPage'

describe('PortalPage loading', () => {
  afterEach(destroyPageTopics)

  it('given no permission, when the page renders, then the children are shown without waiting', () => {
    render(<PortalPage>Page Content</PortalPage>, portalProviders())

    expect(screen.getByText('Page Content')).toBeTruthy()
  })

  it('given no permission, when the user service refuses everything, then the children stay', async () => {
    const { wrapper } = portalProviders(() => Promise.resolve(false))
    const { container } = render(<PortalPage>Content</PortalPage>, { wrapper })

    await act(() => Promise.resolve())

    expect(container.textContent).toBe('Content')
  })

  it('given a pending permission check, when the page renders, then nothing is shown yet', () => {
    const { wrapper } = portalProviders(() => new Promise<boolean>(() => undefined))

    const { container } = render(<PortalPage permission="admin">Secret</PortalPage>, { wrapper })

    expect(container.textContent).toBe('')
  })

  it('given a granted permission, when the check resolves, then the children are shown', async () => {
    render(<PortalPage permission="admin">Secret</PortalPage>, portalProviders())

    expect(await screen.findByText('Secret')).toBeTruthy()
  })
})

describe('PortalPage denied access', () => {
  afterEach(destroyPageTopics)

  it('given a refused permission, when the check resolves, then only title and message are shown', async () => {
    const { wrapper } = portalProviders(() => Promise.resolve(false))

    const { container } = render(<PortalPage permission="admin">Secret</PortalPage>, { wrapper })

    await screen.findByRole('heading', { name: 'Forbidden' })
    expect(container.textContent).toBe('ForbiddenNo access')
  })

  it('given a failing permission check, when it rejects, then access is denied', async () => {
    const { wrapper } = portalProviders(() => Promise.reject(new Error('fail')))

    render(<PortalPage permission="admin">Secret</PortalPage>, { wrapper })

    expect(await screen.findByRole('heading', { name: 'Forbidden' })).toBeTruthy()
  })
})

describe('PortalPage changing permission', () => {
  afterEach(destroyPageTopics)

  it('given a replaced permission, when the old check answers last, then the new answer stays', async () => {
    const answers = new Map<string, (granted: boolean) => void>()
    const hasPermission: UserContextValue['hasPermission'] = (permission) =>
      new Promise((resolve) => answers.set(String(permission), resolve))
    const { wrapper } = portalProviders(hasPermission)
    const { container, rerender } = render(<PortalPage permission="old">Content</PortalPage>, { wrapper })
    rerender(<PortalPage permission="new">Content</PortalPage>)

    await act(() => Promise.resolve(answers.get('new')?.(true)))
    await act(() => Promise.resolve(answers.get('old')?.(false)))

    expect(container.textContent).toBe('Content')
  })
})

describe('PortalPage wrapper', () => {
  afterEach(destroyPageTopics)

  it('given no class name or style, when the page renders, then the wrapper has the default look', () => {
    const { container } = render(<PortalPage>Content</PortalPage>, portalProviders())

    expect(container.firstElementChild?.getAttribute('class')).toBe('portal-page')
    expect(container.firstElementChild?.getAttribute('style')).toBe(
      'display: block; padding: var(--page-padding, 1rem); height: 100%;'
    )
  })

  it('given a class name, when the page renders, then it is added to portal-page', () => {
    const { container } = render(<PortalPage className="custom">Content</PortalPage>, portalProviders())

    expect(container.firstElementChild?.getAttribute('class')).toBe('portal-page custom')
  })

  it('given a changed style, when the page re-renders, then the style overrides the defaults', () => {
    const { container, rerender } = render(<PortalPage>Content</PortalPage>, portalProviders())

    rerender(<PortalPage style={{ height: '50%' }}>Content</PortalPage>)

    expect(container.firstElementChild?.getAttribute('style')).toContain('height: 50%;')
  })
})
