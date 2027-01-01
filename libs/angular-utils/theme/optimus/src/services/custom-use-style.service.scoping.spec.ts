import {
  compact,
  createUseStyle,
  mfeCase,
  removeStyleElements,
  scopeCases,
  scopedCss,
  settle,
  shellCase,
  styleElements,
  supportsCss,
  variablesCss,
} from './custom-use-style.service.test-helpers'

const componentCss = '.p-button{color:var(--p-button-primary-color)}'

describe('CustomUseStyle scoping', () => {
  beforeEach(() => {
    removeStyleElements()
    vi.stubGlobal('CSSScopeRule', class {})
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    removeStyleElements()
  })

  describe.each(scopeCases)('given $scope', (scopeCase) => {
    const { styleId, nameSuffix, prefix } = scopeCase

    it('when variables are used, then one scoped style with the variables of the scope is written', async () => {
      const service = await createUseStyle(scopeCase)

      service.use(variablesCss, { name: 'semantic-variables' })
      await settle()

      expect(styleElements()).toHaveLength(1)
      expect(compact(styleElements()[0].textContent)).toBe(
        scopedCss(styleId, `:scope{${prefix}primary-color: '#ababab';}`)
      )
    })

    it('when component styles are used, then they are scoped and use the variables of the scope', async () => {
      const service = await createUseStyle(scopeCase)

      service.use(componentCss, { name: 'button-styles' })
      await settle()

      expect(compact(styleElements()[0].textContent)).toBe(
        scopedCss(styleId, `.p-button{color:var(${prefix}button-primary-color)}`)
      )
    })

    it('when the browser has no scope rule, then the styles are wrapped in a supports rule', async () => {
      vi.stubGlobal('CSSScopeRule', undefined)
      const service = await createUseStyle(scopeCase)

      service.use(componentCss, { name: 'button-styles' })
      await settle()

      expect(compact(styleElements()[0].textContent)).toBe(
        supportsCss(styleId, `.p-button{color:var(${prefix}button-primary-color)}`)
      )
    })

    it('when styles are used with a name, then the style element is identified by name and scope', async () => {
      const service = await createUseStyle(scopeCase)

      service.use(componentCss, { name: 'button-styles' })
      await settle()

      expect(styleElements()[0].dataset['optimusStyleId']).toBe(`button-styles${nameSuffix}`)
    })
  })

  it('given an MFE, when styles are used without options, then the style element is identified by the scope', async () => {
    const service = await createUseStyle(mfeCase)

    service.use(componentCss)
    await settle()

    expect(styleElements()[0].dataset['optimusStyleId']).toBe(mfeCase.nameSuffix)
  })

  it('given the shell, when styles are used without options, then the style element has an empty identifier', async () => {
    const service = await createUseStyle(shellCase)

    service.use(componentCss)
    await settle()

    expect(styleElements()[0].dataset['optimusStyleId']).toBe('')
  })

  it.each([shellCase, mfeCase])(
    'given $scope, when styles are used without options, then the scoped styles are written',
    async (scopeCase) => {
      const service = await createUseStyle(scopeCase)

      service.use(componentCss)
      await settle()

      expect(compact(styleElements()[0].textContent)).toBe(
        scopedCss(scopeCase.styleId, `.p-button{color:var(${scopeCase.prefix}button-primary-color)}`)
      )
    }
  )

  it('given used styles, when the same name is used with new css, then the style element is updated', async () => {
    const service = await createUseStyle(mfeCase)
    service.use(variablesCss, { name: 'semantic-variables' })
    await settle()
    const [first] = styleElements()

    service.use(":root{--p-primary-color: '#aabbcc';}", { name: 'semantic-variables' })
    await settle()

    expect(styleElements()).toEqual([first])
    expect(compact(first.textContent)).toBe(
      scopedCss(mfeCase.styleId, `:scope{${mfeCase.prefix}primary-color: '#aabbcc';}`)
    )
  })
})
