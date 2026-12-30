import { render, waitFor } from '@testing-library/react'
import { PrimeReactStyleProvider } from './index'
import * as scopingModule from '../../scopingFunctionality'

const mockDetach = vi.fn()

vi.mock('../../scopingFunctionality', () => ({
  attachPrimeReactScoper: vi.fn(),
}))

vi.mock('../../../../utils/withAppGlobals', () => ({
  useAppGlobals: vi.fn(() => ({ PRODUCT_NAME: 'my-product' })),
}))

describe('PrimeReactStyleProvider (remotes)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(scopingModule.attachPrimeReactScoper).mockReturnValue(mockDetach)
  })

  it('renders children after scoper attach', async () => {
    const { getByText } = render(
      <PrimeReactStyleProvider>
        <span>remote-content</span>
      </PrimeReactStyleProvider>
    )

    await waitFor(() => {
      expect(getByText('remote-content')).toBeDefined()
    })

    expect(scopingModule.attachPrimeReactScoper).toHaveBeenCalledTimes(1)
  })

  it('attaches and detaches scoper with expected remote id', async () => {
    const { unmount, getByText } = render(
      <PrimeReactStyleProvider>
        <span>remote-content</span>
      </PrimeReactStyleProvider>
    )

    await waitFor(() => {
      expect(getByText('remote-content')).toBeDefined()
    })

    expect(scopingModule.attachPrimeReactScoper).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'my-product|my-product',
        scopeRootSelector: '[data-style-id="my-product|my-product"]',
        bootstrapExisting: true,
        blockFurtherUpdatesForCapturedIds: true,
        dataPrimereactStyleName: 'remote',
        freezeAfterFirstUpdate: true,
        productName: 'my-product',
      })
    )

    unmount()
    expect(mockDetach).toHaveBeenCalled()
  })
})
