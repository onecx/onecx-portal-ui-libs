import { inject, InjectionToken } from '@angular/core'
import {
  compact,
  createUseStyle,
  mfeCase,
  overrideElements,
  redOverrides,
  removeStyleElements,
  scopeCases,
  scopedCss,
  settle,
  styleElements,
  variablesCss,
} from './custom-use-style.service.test-helpers'

const overrideColor = new InjectionToken<string>('override-color')
const options = { name: 'semantic-variables' }
const overrideCss = (styleId: string, prefix: string, color: string) =>
  scopedCss(styleId, `:scope,:host{${prefix}primary-color:${color};}`)

describe('CustomUseStyle overrides', () => {
  beforeEach(() => {
    removeStyleElements()
    vi.stubGlobal('CSSScopeRule', class {})
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    removeStyleElements()
  })

  it.each(scopeCases)(
    'given $scope with overrides, when styles are used, then a second style element holds the overrides of the scope',
    async (scopeCase) => {
      const service = await createUseStyle(scopeCase, redOverrides)

      service.use(variablesCss, options)
      await settle()

      expect(styleElements()).toHaveLength(2)
      expect(document.head.lastElementChild).toBe(overrideElements()[0])
      expect(overrideElements()[0].dataset['variableOverrideId']).toBe(scopeCase.styleId)
      expect(compact(overrideElements()[0].textContent)).toBe(overrideCss(scopeCase.styleId, scopeCase.prefix, 'red'))
    }
  )

  it.each([
    ['a promise', Promise.resolve(redOverrides)],
    ['a function', () => redOverrides],
    ['an async function', async () => redOverrides],
  ])('given overrides as %s, when styles are used, then the resolved overrides are written', async (_, overrides) => {
    const service = await createUseStyle(mfeCase, overrides)

    service.use(variablesCss, options)
    await settle()

    expect(compact(overrideElements()[0]?.textContent)).toBe(overrideCss(mfeCase.styleId, mfeCase.prefix, 'red'))
  })

  it('given a factory, when the service is created, then the factory is not run before styles are used', async () => {
    const factory = vi.fn(() => redOverrides)

    await createUseStyle(mfeCase, factory)

    expect(factory).not.toHaveBeenCalled()
  })

  it('given a factory that injects, when styles are used, then it runs in an injection context', async () => {
    const factory = () => ({ semantic: { primaryColor: inject(overrideColor) } })
    const service = await createUseStyle(mfeCase, factory, [{ provide: overrideColor, useValue: 'purple' }])

    service.use(variablesCss, options)
    await settle()

    expect(compact(overrideElements()[0]?.textContent)).toBe(overrideCss(mfeCase.styleId, mfeCase.prefix, 'purple'))
  })

  it('given no overrides, when styles are used, then only the regular style element is created', async () => {
    const service = await createUseStyle(mfeCase)

    service.use(variablesCss, options)
    await settle()

    expect(styleElements()).toHaveLength(1)
    expect(overrideElements()).toHaveLength(0)
  })

  it('given overrides without variables, when styles are used, then no override element is created', async () => {
    const service = await createUseStyle(mfeCase, {})

    service.use(variablesCss, options)
    await settle()

    expect(styleElements()).toHaveLength(1)
    expect(overrideElements()).toHaveLength(0)
  })

  it('given an override element, when styles are used again, then its content is replaced without a duplicate', async () => {
    const factory = vi
      .fn()
      .mockReturnValueOnce(redOverrides)
      .mockReturnValue({ semantic: { primaryColor: 'blue' } })
    const service = await createUseStyle(mfeCase, factory)
    service.use(variablesCss, options)
    await settle()
    const [first] = overrideElements()

    service.use(variablesCss, options)
    await settle()

    expect(overrideElements()).toEqual([first])
    expect(compact(first.textContent)).toBe(overrideCss(mfeCase.styleId, mfeCase.prefix, 'blue'))
  })

  it('given an override element, when further styles are used, then it is moved behind them', async () => {
    const service = await createUseStyle(mfeCase, redOverrides)
    service.use(variablesCss, options)
    await settle()

    service.use('.p-button{}', { name: 'button-styles' })
    await settle()

    expect(styleElements()).toHaveLength(3)
    expect(document.head.lastElementChild).toBe(overrideElements()[0])
  })
})
