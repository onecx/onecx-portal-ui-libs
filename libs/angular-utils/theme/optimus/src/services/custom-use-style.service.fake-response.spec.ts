import {
  createUseStyle,
  mfeCase,
  removeStyleElements,
  settle,
  variablesCss,
} from './custom-use-style.service.test-helpers'

describe('CustomUseStyle use response', () => {
  beforeEach(() => {
    removeStyleElements()
    vi.stubGlobal('CSSScopeRule', class {})
  })

  afterEach(async () => {
    await settle()
    vi.unstubAllGlobals()
    removeStyleElements()
  })

  it('given options with an id, when styles are used, then the response holds the id and the unscoped css', async () => {
    const service = await createUseStyle(mfeCase)

    const response = service.use(variablesCss, { name: 'semantic-variables', id: 'my-id' })

    expect(response.id).toBe('my-id')
    expect(response.css).toBe(variablesCss)
  })

  it.each(['name', 'el'] as const)(
    'given used styles, when %s of the response is read, then it is undefined',
    async (property) => {
      const service = await createUseStyle(mfeCase)

      const response = service.use(variablesCss, { name: 'semantic-variables' })

      expect(response[property]).toBeUndefined()
    }
  )
})
