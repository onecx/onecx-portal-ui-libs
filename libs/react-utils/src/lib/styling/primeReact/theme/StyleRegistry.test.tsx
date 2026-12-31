import type { ReactNode } from 'react'
import { act, render, screen, waitFor } from '@testing-library/react'
import StyleRegistry from './StyleRegistry'
import applyThemeVariables from './applyThemeVariables'
import * as scopedStyleContainerMock from './scopedStyleContainer'

let emitTheme: ((theme: unknown) => void) | undefined
const unsubscribeSpy = vi.fn()
const destroySpy = vi.fn()

vi.mock('primereact/api', () => ({
  PrimeReactProvider: ({ children, value }: { children?: ReactNode; value?: unknown }) => (
    <div data-testid="prime-react-provider" data-value={JSON.stringify(value)}>
      {children}
    </div>
  ),
}))

vi.mock('@onecx/integration-interface', () => ({
  CurrentThemeTopic: class {
    subscribe(callback: (theme: unknown) => void) {
      emitTheme = callback
      return {
        unsubscribe: unsubscribeSpy,
      }
    }
    destroy() {
      destroySpy()
    }
  },
}))

vi.mock('./applyThemeVariables', () => ({
  default: vi.fn(),
}))

vi.mock('./scopedStyleContainer', () => ({
  getOrCreateScopedStyleContainer: vi.fn(() => ({
    querySelector: vi.fn(),
    querySelectorAll: vi.fn(() => []),
    appendChild: vi.fn(),
  })),
}))

vi.mock('../../../utils/withAppGlobals', () => ({
  useAppGlobals: () => ({
    PRODUCT_NAME: 'demo-app',
  }),
}))

const { getOrCreateScopedStyleContainer } = scopedStyleContainerMock

describe('StyleRegistry', () => {
  beforeEach(() => {
    emitTheme = undefined
    unsubscribeSpy.mockReset()
    destroySpy.mockReset()
    vi.mocked(applyThemeVariables).mockReset()
    vi.mocked(getOrCreateScopedStyleContainer).mockReset()
  })

  it('creates scoped style container, renders children immediately, and applies theme variables when theme arrives', async () => {
    const theme = { properties: { colors: { primary: '#111' } } }

    render(
      <StyleRegistry>
        <div>content</div>
      </StyleRegistry>
    )

    expect(screen.queryByText('content')).not.toBeNull()
    expect(vi.mocked(getOrCreateScopedStyleContainer)).toHaveBeenCalledWith('demo-app|demo-app')

    act(() => {
      emitTheme?.(theme)
    })

    await waitFor(() => {
      expect(vi.mocked(applyThemeVariables)).toHaveBeenCalledWith(theme, 'demo-app|demo-app')
    })
  })

  it('unsubscribes and destroys theme topic on unmount', () => {
    const { unmount } = render(
      <StyleRegistry>
        <div>content</div>
      </StyleRegistry>
    )

    unmount()

    expect(unsubscribeSpy).toHaveBeenCalledTimes(1)
    expect(destroySpy).toHaveBeenCalledTimes(1)
  })
})
