import { render } from '@testing-library/react'
import { PortalPage } from './portalPage'
import * as loggerMock from './logger.utils'
import * as integrationMock from '@onecx/react-integration-interface'
import type { Mock } from 'vitest'

vi.mock('./logger.utils', () => {
  const mockLogger = {
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  }
  return {
    createLogger: vi.fn(() => mockLogger),
    __mockLogger: mockLogger,
  }
})

const { __mockLogger: mockLogger } = loggerMock as typeof loggerMock & {
  __mockLogger: { debug: Mock; info: Mock; warn: Mock; error: Mock }
}

vi.mock('@onecx/react-integration-interface', () => ({
  useAppState: vi.fn(() => ({
    currentPage$: { publish: vi.fn() },
  })),
  useUserService: vi.fn(() => ({
    hasPermission: vi.fn(() => Promise.resolve(true)),
  })),
}))

vi.mock('react-i18next', () => ({
  useTranslation: vi.fn(() => ({
    t: vi.fn((key: string) => key),
  })),
}))

describe('PortalPage', () => {
  let mockPublish: Mock

  beforeEach(() => {
    vi.clearAllMocks()
    mockPublish = vi.fn()
    ;(integrationMock.useAppState as Mock).mockReturnValue({ currentPage$: { publish: mockPublish } })
  })

  it('should render children when no permission is required', () => {
    const { container } = render(<PortalPage>Page Content</PortalPage>)
    expect(container.textContent).toContain('Page Content')
  })

  it('should render unauthorized message when permission is denied', async () => {
    ;(integrationMock.useUserService as Mock).mockReturnValue({ hasPermission: vi.fn(() => Promise.resolve(false)) })

    const { container, findByText } = render(<PortalPage permission="admin">Secret Content</PortalPage>)
    const unauthorized = await findByText('OCX_PORTAL_PAGE.UNAUTHORIZED_TITLE')
    expect(unauthorized).toBeDefined()
    expect(unauthorized.tagName).toBe('H1')
    expect(container.textContent).not.toContain('Secret Content')
  })

  it('should deny access when permission check throws', async () => {
    ;(integrationMock.useUserService as Mock).mockReturnValue({
      hasPermission: vi.fn(() => Promise.reject(new Error('fail'))),
    })

    const { findByText } = render(
      <PortalPage permission="admin" helpArticleId="help-123">
        Secret Content
      </PortalPage>
    )
    const unauthorized = await findByText('OCX_PORTAL_PAGE.UNAUTHORIZED_TITLE')
    expect(unauthorized).toBeDefined()
    expect(mockLogger.warn).toHaveBeenCalledWith('Failed to resolve permission for PortalPage', expect.any(Error))
  })

  it('should publish current page info', () => {
    render(
      <PortalPage helpArticleId="help-123" pageName="Test Page" applicationId="app-1" permission="read">
        Content
      </PortalPage>
    )

    expect(mockPublish).toHaveBeenCalledWith(
      expect.objectContaining({
        helpArticleId: 'help-123',
        pageName: 'Test Page',
        applicationId: 'app-1',
        permission: 'read',
      })
    )
  })

  it('should join permission array with comma', () => {
    render(<PortalPage permission={['read', 'write']}>Content</PortalPage>)

    expect(mockPublish).toHaveBeenCalledWith(expect.objectContaining({ permission: 'read,write' }))
  })

  it('should apply custom className and style', () => {
    const { container } = render(
      <PortalPage className="custom-class" style={{ color: 'red' }}>
        Content
      </PortalPage>
    )
    const wrapper = container.firstChild as HTMLElement
    expect(wrapper.className).toContain('custom-class')
    expect(wrapper.style.color).toBe('red')
  })

  it('should warn when helpArticleId is not set', () => {
    render(<PortalPage>Content</PortalPage>)
    expect(mockLogger.warn).toHaveBeenCalledWith(expect.stringContaining('helpArticleId'))
  })
})
