import { render, act } from '@testing-library/react'
import { BehaviorSubject, of } from 'rxjs'
import { useSlot as useSlotOriginal } from '../hooks/useSlot'
import { SlotComponent } from './slot'
import type { Mock } from 'vitest'

vi.mock('../hooks/useSlot', () => ({
  useSlot: vi.fn(),
}))

const useSlot = useSlotOriginal as Mock

const flushPromises = () => new Promise((resolve) => setTimeout(resolve, 0))

function setupSlotService(overrides: Record<string, any> = {}) {
  return {
    getComponentsForSlot: vi.fn(() => of([])),
    isSomeComponentDefinedForSlot: vi.fn(() => of(false)),
    ...overrides,
  }
}

const actFlush = () =>
  act(async () => {
    await flushPromises()
    await flushPromises()
  })

function makeSlotEntry(
  elementName: string,
  {
    remoteOverrides = {},
    ...rest
  }: { remoteOverrides?: Record<string, any>; componentType?: any; permissions?: any } = {}
) {
  return {
    componentType: 'componentType' in rest ? rest.componentType : Promise.resolve({}),
    remoteComponent: { appId: 'a', productName: 'p', baseUrl: '/', elementName, ...remoteOverrides },
    permissions: 'permissions' in rest ? rest.permissions : Promise.resolve([]),
  }
}

function setupComponentSlot(entries: any[]) {
  const components$ = new BehaviorSubject(entries)
  useSlot.mockReturnValue(setupSlotService({ getComponentsForSlot: () => components$ }))
  return components$
}

function renderSlot(props: Record<string, any> = {}) {
  return render(<SlotComponent name="test-slot" {...props} />)
}

describe('SlotComponent', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should be a function component', () => {
    expect(typeof SlotComponent).toBe('function')
  })

  it('should render without crashing', () => {
    useSlot.mockReturnValue(setupSlotService())
    const { container } = renderSlot()
    expect(container.innerHTML).toBeDefined()
  })

  it('should render skeleton text when components are present', () => {
    setupComponentSlot([{ componentType: undefined, remoteComponent: {}, permissions: [] }])
    const { container } = renderSlot({ skeleton: 'Loading...' })
    expect(container.textContent).toContain('Loading...')
  })

  it('should render placeholder div for each component', () => {
    setupComponentSlot([
      { componentType: undefined, remoteComponent: {}, permissions: [] },
      { componentType: undefined, remoteComponent: {}, permissions: [] },
    ])
    const { container } = renderSlot()
    expect(container.querySelectorAll('div[id^="slot-"]')).toHaveLength(2)
  })

  it('should update DOM when observable emits new components', async () => {
    const components$ = setupComponentSlot([])
    const { container } = renderSlot()
    expect(container.querySelectorAll('div[id^="slot-"]')).toHaveLength(0)

    await act(async () => {
      components$.next([{ componentType: undefined, remoteComponent: {}, permissions: [] }])
      await flushPromises()
    })
    expect(container.querySelectorAll('div[id^="slot-"]')).toHaveLength(1)
  })

  it('should log error when slotService is not provided', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    useSlot.mockReturnValue(undefined)
    renderSlot()
    expect(consoleSpy).toHaveBeenCalledWith(expect.stringContaining('SLOT_SERVICE token'))
    consoleSpy.mockRestore()
  })

  it('should not crash when components$ is undefined', () => {
    useSlot.mockReturnValue(setupSlotService({ getComponentsForSlot: () => undefined }))
    const { container } = renderSlot()
    expect(container.querySelectorAll('div[id^="slot-"]')).toHaveLength(0)
  })

  it('should clean up view containers on unmount', async () => {
    setupComponentSlot([{ componentType: undefined, remoteComponent: {}, permissions: [] }])
    const { container, unmount } = renderSlot()
    expect(container.querySelectorAll('div[id^="slot-"]')).toHaveLength(1)

    await act(async () => {
      unmount()
      await flushPromises()
    })
    expect(container.innerHTML).toBe('')
  })

  it('should not create element when componentType is falsy', async () => {
    const createSpy = vi.spyOn(document, 'createElement')
    setupComponentSlot([makeSlotEntry('test-el', { componentType: undefined })])
    renderSlot()
    await actFlush()
    expect(createSpy).not.toHaveBeenCalledWith('test-el')
    createSpy.mockRestore()
  })

  it('should create custom element when componentType resolves to truthy value', async () => {
    const createSpy = vi.spyOn(document, 'createElement')
    setupComponentSlot([makeSlotEntry('my-element', { remoteOverrides: { appId: 'app1', productName: 'prod1' } })])
    await act(async () => {
      renderSlot()
      await flushPromises()
      await flushPromises()
    })
    expect(createSpy).toHaveBeenCalledWith('my-element')
    createSpy.mockRestore()
  })

  it('should set data-style-id and data-style-isolation on created element', async () => {
    setupComponentSlot([makeSlotEntry('styled-el', { remoteOverrides: { appId: 'my-app', productName: 'my-prod' } })])
    const { container } = renderSlot()
    await actFlush()

    const el = container.querySelector('styled-el') as HTMLElement | null
    expect(el).not.toBeNull()
    expect(el?.dataset['styleId']).toBe('my-prod|my-app')
    expect(el?.hasAttribute('data-style-isolation')).toBe(true)
  })

  it('should set ocxRemoteComponentConfig on created element', async () => {
    setupComponentSlot([
      makeSlotEntry('cfg-el', {
        remoteOverrides: { appId: 'cfg-app', productName: 'cfg-prod', baseUrl: '/base' },
        permissions: Promise.resolve(['read', 'write']),
      }),
    ])
    const { container } = renderSlot()
    await actFlush()

    const el = container.querySelector('cfg-el') as any
    expect(el).not.toBeNull()
    expect(el['ocxRemoteComponentConfig']).toEqual({
      appId: 'cfg-app',
      productName: 'cfg-prod',
      baseUrl: '/base',
      permissions: ['read', 'write'],
    })
  })

  it('should apply inputs to created HTML element via setProps', async () => {
    setupComponentSlot([makeSlotEntry('input-el')])
    const { container } = renderSlot({ inputs: { myInput: 'hello' } })
    await actFlush()

    const el = container.querySelector('input-el') as any
    expect(el).not.toBeNull()
    expect(el['myInput']).toBe('hello')
  })

  it('should not create element when componentType Promise resolves to falsy', async () => {
    const createSpy = vi.spyOn(document, 'createElement')
    setupComponentSlot([makeSlotEntry('null-resolved-el', { componentType: Promise.resolve(undefined) })])
    renderSlot()
    await actFlush()
    expect(createSpy).not.toHaveBeenCalledWith('null-resolved-el')
    createSpy.mockRestore()
  })

  it('should reuse existing element when already present in view container', async () => {
    const createSpy = vi.spyOn(document, 'createElement')
    const components$ = setupComponentSlot([makeSlotEntry('reuse-el')])
    renderSlot()
    await actFlush()

    const firstCount = createSpy.mock.calls.filter((args) => args[0] === 'reuse-el').length

    await act(async () => {
      components$.next([...components$.getValue()])
      await flushPromises()
      await flushPromises()
    })

    const secondCount = createSpy.mock.calls.filter((args) => args[0] === 'reuse-el').length
    expect(secondCount).toBe(firstCount)
    createSpy.mockRestore()
  })
})
