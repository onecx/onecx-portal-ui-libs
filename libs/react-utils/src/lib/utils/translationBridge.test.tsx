import { render } from '@testing-library/react'
import { TranslationBridge } from './translationBridge'
import * as i18nMock from 'react-i18next'
import * as integrationMock from '@onecx/react-integration-interface'
import type { Mock } from 'vitest'

const mockChangeLanguage = vi.fn()

vi.mock('react-i18next', () => ({
  useTranslation: vi.fn(() => ({
    i18n: { changeLanguage: mockChangeLanguage, isInitialized: true },
  })),
}))

vi.mock('@onecx/react-integration-interface', () => ({
  useUserService: vi.fn(() => ({
    lang$: {
      subscribe: vi.fn(() => ({ unsubscribe: vi.fn() })),
    },
  })),
}))

describe('TranslationBridge', () => {
  const { useTranslation } = i18nMock as unknown as { useTranslation: Mock }
  const { useUserService } = integrationMock as unknown as { useUserService: Mock }

  beforeEach(() => {
    vi.clearAllMocks()
    useTranslation.mockReturnValue({
      i18n: { changeLanguage: mockChangeLanguage, isInitialized: true },
    })
    useUserService.mockReturnValue({
      lang$: { subscribe: vi.fn(() => ({ unsubscribe: vi.fn() })) },
    })
  })

  it('should render null', () => {
    const { container } = render(<TranslationBridge />)
    expect(container.innerHTML).toBe('')
  })

  it('should subscribe to lang$ on mount', () => {
    const mockSubscribe = vi.fn(() => ({ unsubscribe: vi.fn() }))
    useUserService.mockReturnValue({ lang$: { subscribe: mockSubscribe } })

    render(<TranslationBridge />)
    expect(mockSubscribe).toHaveBeenCalled()
  })

  it('should unsubscribe from lang$ on unmount', () => {
    const mockUnsubscribe = vi.fn()
    useUserService.mockReturnValue({
      lang$: { subscribe: vi.fn(() => ({ unsubscribe: mockUnsubscribe })) },
    })

    const { unmount } = render(<TranslationBridge />)
    unmount()
    expect(mockUnsubscribe).toHaveBeenCalled()
  })

  it('should call i18n.changeLanguage when lang emits', () => {
    let capturedCallback!: (lang: string) => void

    useUserService.mockReturnValue({
      lang$: {
        subscribe: vi.fn((cb: (lang: string) => void) => {
          capturedCallback = cb
          return { unsubscribe: vi.fn() }
        }),
      },
    })

    render(<TranslationBridge />)
    capturedCallback('de')
    expect(mockChangeLanguage).toHaveBeenCalledWith('de')
  })

  it('should skip changeLanguage when i18n is not initialized', () => {
    let capturedCallback!: (lang: string) => void

    useTranslation.mockReturnValue({
      i18n: { changeLanguage: mockChangeLanguage, isInitialized: false },
    })
    useUserService.mockReturnValue({
      lang$: {
        subscribe: vi.fn((cb: (lang: string) => void) => {
          capturedCallback = cb
          return { unsubscribe: vi.fn() }
        }),
      },
    })

    render(<TranslationBridge />)
    capturedCallback('de')
    expect(mockChangeLanguage).not.toHaveBeenCalled()
  })

  it('should re-subscribe when lang$ reference changes', () => {
    const mockSubscribe1 = vi.fn(() => ({ unsubscribe: vi.fn() }))
    const mockSubscribe2 = vi.fn(() => ({ unsubscribe: vi.fn() }))

    useUserService.mockReturnValue({ lang$: { subscribe: mockSubscribe1 } })

    const { rerender } = render(<TranslationBridge />)
    expect(mockSubscribe1).toHaveBeenCalledTimes(1)

    useUserService.mockReturnValue({ lang$: { subscribe: mockSubscribe2 } })
    rerender(<TranslationBridge />)

    expect(mockSubscribe2).toHaveBeenCalledTimes(1)
  })
})
