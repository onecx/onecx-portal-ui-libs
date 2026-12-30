import { ensureOriginMockExists } from './OriginMock'

describe('ensureOriginMockExists', () => {
  const originalOrigin = global.origin

  afterEach(() => {
    ;(global as any).origin = originalOrigin
  })

  it('sets an empty origin when none exists', () => {
    delete (global as any).origin

    ensureOriginMockExists()

    expect(global.origin).toBe('')
  })

  it('keeps an existing origin untouched', () => {
    ;(global as any).origin = 'https://example.com'

    ensureOriginMockExists()

    expect(global.origin).toBe('https://example.com')
  })
})
