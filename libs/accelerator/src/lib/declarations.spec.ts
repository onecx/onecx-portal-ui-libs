/**
 * @vitest-environment jsdom
 */

import { ensureProperty } from './utils/ensure-property.utils'

describe('declarations', () => {
  const ACC_KEY = '@onecx/accelerator'

  type AcceleratorState = typeof import('./declarations').acceleratorState

  let originalAcceleratorState: unknown

  beforeEach(() => {
    vi.resetModules()

    originalAcceleratorState = Reflect.get(globalThis, ACC_KEY)
    Reflect.deleteProperty(globalThis, ACC_KEY)
  })

  afterEach(() => {
    vi.restoreAllMocks()

    if (originalAcceleratorState === undefined) {
      Reflect.deleteProperty(globalThis, ACC_KEY)
    } else {
      Reflect.set(globalThis, ACC_KEY, originalAcceleratorState)
    }

    vi.resetModules()
  })

  it('defaults topic.tabId to 0 when performance.now returns undefined', async () => {
    vi.spyOn(globalThis.performance, 'now').mockImplementation(() => undefined as unknown as number)

    vi.resetModules()
    const acceleratorState: AcceleratorState = (await import('./declarations')).acceleratorState

    const g = ensureProperty(acceleratorState, [ACC_KEY, 'topic', 'tabId'], 0)
    expect(g[ACC_KEY].topic.tabId).toBe(0)
  })

  it('keeps topic.tabId at 0 when performance.now returns 0', async () => {
    vi.spyOn(globalThis.performance, 'now').mockReturnValue(0)

    vi.resetModules()
    const acceleratorState: AcceleratorState = (await import('./declarations')).acceleratorState

    const g = ensureProperty(acceleratorState, [ACC_KEY, 'topic', 'tabId'], 0)
    expect(g[ACC_KEY].topic.tabId).toBe(0)
  })
})
