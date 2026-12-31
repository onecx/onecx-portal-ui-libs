let forcedColorsActive = false
// Shared listener store for the full Vitest runtime. Tests/components are expected
// to remove listeners they register to avoid cross-test leakage.
const forcedColorsListeners = new Set<(event: MediaQueryListEvent) => void>()

// Minimal MediaQueryList mock for '(forced-colors: active)'. It supports the
// listener APIs used in tests, but does not try to emulate full browser behavior.
const forcedColorsMediaQuery = {
  media: '(forced-colors: active)',
  get matches() {
    return forcedColorsActive
  },
  onchange: null,
  addListener: vi.fn((listener: (event: MediaQueryListEvent) => void) => {
    forcedColorsListeners.add(listener)
  }),
  removeListener: vi.fn((listener: (event: MediaQueryListEvent) => void) => {
    forcedColorsListeners.delete(listener)
  }),
  addEventListener: vi.fn((type: string, listener: (event: MediaQueryListEvent) => void) => {
    if (type === 'change') forcedColorsListeners.add(listener)
  }),
  removeEventListener: vi.fn((type: string, listener: (event: MediaQueryListEvent) => void) => {
    if (type === 'change') forcedColorsListeners.delete(listener)
  }),
  dispatchEvent: vi.fn((event: Event) => {
    forcedColorsListeners.forEach((listener) => listener(event as MediaQueryListEvent))
    return true
  }),
} as unknown as MediaQueryList

// Global monkey patch for matchMedia used by all tests in this project.
Object.defineProperty(globalThis, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => {
    if (query === '(forced-colors: active)') return forcedColorsMediaQuery
    return {
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(), // deprecated
      removeListener: vi.fn(), // deprecated
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }
  }),
})

// Test helper to toggle contrast mode and notify current listeners.
Object.defineProperty(globalThis, '__setForcedColorsActive', {
  writable: true,
  value: (active: boolean) => {
    forcedColorsActive = active
    const event = {
      media: '(forced-colors: active)',
      matches: forcedColorsActive,
    } as MediaQueryListEvent
    forcedColorsListeners.forEach((listener) => listener(event))
  },
})

async function withMockedDocument<T>(value: Document | null | undefined, callback: () => T | Promise<T>): Promise<T> {
  const originalDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'document')

  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    writable: true,
    value,
  })

  try {
    return await callback()
  } finally {
    if (originalDescriptor) {
      Object.defineProperty(globalThis, 'document', originalDescriptor)
    }
  }
}

export async function withDocumentUndefined<T>(callback: () => T | Promise<T>): Promise<T> {
  return withMockedDocument(undefined, callback)
}

// Jest's jsdom environment has no BroadcastChannel, Vitest keeps the one of Node. With it, a delayed topic
// message is posted to a channel that `destroy()` already closed, which Vitest reports as an unhandled error.
Reflect.deleteProperty(globalThis, 'BroadcastChannel')
