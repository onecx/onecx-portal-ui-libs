type Namespace = Window['@onecx/angular-utils']

const NAMESPACE = '@onecx/angular-utils'

async function loadDeclarations(): Promise<void> {
  vi.resetModules()
  await import('./declarations')
}

describe('declarations', () => {
  let previous: Namespace

  beforeEach(() => {
    previous = window[NAMESPACE]
    Reflect.deleteProperty(window, NAMESPACE)
  })

  afterEach(() => {
    Reflect.deleteProperty(window, NAMESPACE)
    Object.assign(window, previous && { [NAMESPACE]: previous })
  })

  it('given no namespace, when the module is loaded, then an empty guards object is created', async () => {
    await loadDeclarations()

    expect(window[NAMESPACE].guards).toEqual({})
  }, 30_000)

  it('given a host enabled debugging, when the module is loaded, then debugging stays enabled', async () => {
    window[NAMESPACE] = { guards: { debug: true } }

    await loadDeclarations()

    expect(window[NAMESPACE].guards?.debug).toBe(true)
  }, 30_000)

  it('given a namespace without guards, when the module is loaded, then only an empty guards object is added', async () => {
    const namespace: Namespace & { other: number } = { other: 1 }
    window[NAMESPACE] = namespace

    await loadDeclarations()

    expect(window[NAMESPACE]).toEqual({ other: 1, guards: {} })
  }, 30_000)
})
