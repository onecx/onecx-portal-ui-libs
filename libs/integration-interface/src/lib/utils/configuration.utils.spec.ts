import { getInlinedConfig, LoadRemoteConfig, resolveConfig, resolveConfigPayload } from './configuration.utils'

const resolvers = [{ resolve: resolveConfig }, { resolve: resolveConfigPayload }]

function inlineConfig(config: Record<string, string>) {
  Reflect.set(globalThis, 'APP_CONFIG', config)
}

function createLoader(remoteConfig: Record<string, string> = {}) {
  return vi.fn<LoadRemoteConfig>().mockResolvedValue(remoteConfig)
}

// An `env.json` with the content `null`.
const loadNullConfig: LoadRemoteConfig = async () => JSON.parse('null')

afterEach(() => {
  Reflect.deleteProperty(globalThis, 'APP_CONFIG')
})

describe('getInlinedConfig', () => {
  it('given an inlined APP_CONFIG, when it is read, then that object is returned', () => {
    const config = { KEYCLOAK_REALM: 'inlined' }
    inlineConfig(config)

    const result = getInlinedConfig()

    expect(result).toBe(config)
  })

  it('given no inlined APP_CONFIG, when it is read, then undefined is returned', () => {
    const result = getInlinedConfig()

    expect(result).toBeUndefined()
  })
})

describe.each(resolvers)('$resolve.name', ({ resolve }) => {
  it('given an inlined config, when resolved, then it wins and nothing is loaded', async () => {
    inlineConfig({ a: 'inlined' })
    const loadRemoteConfig = createLoader({ a: 'remote' })

    const result = await resolve({ defaultConfig: { b: 'default' }, loadRemoteConfig })

    expect(result).toEqual({ config: { a: 'inlined' }, source: 'inlined' })
    expect(loadRemoteConfig).not.toHaveBeenCalled()
  })

  it('given the remote load is skipped, when resolved, then the default config is used', async () => {
    const loadRemoteConfig = createLoader({ a: 'remote' })

    const result = await resolve({ defaultConfig: { a: 'default' }, skipRemoteConfigLoad: true, loadRemoteConfig })

    expect(result).toEqual({ config: { a: 'default' }, source: 'default' })
    expect(loadRemoteConfig).not.toHaveBeenCalled()
  })

  it('given a skipped remote load and no default config, when resolved, then the config is empty', async () => {
    const result = await resolve({ skipRemoteConfigLoad: true, loadRemoteConfig: createLoader() })

    expect(result).toEqual({ config: {}, source: 'default' })
  })

  it('given no remote config URL, when resolved, then assets/env.json is loaded', async () => {
    const loadRemoteConfig = createLoader()

    await resolve({ loadRemoteConfig })

    expect(loadRemoteConfig).toHaveBeenCalledWith('assets/env.json')
  })

  it('given a remote config URL, when resolved, then that URL is loaded', async () => {
    const loadRemoteConfig = createLoader()

    await resolve({ remoteConfigURL: 'config/other.json', loadRemoteConfig })

    expect(loadRemoteConfig).toHaveBeenCalledWith('config/other.json')
  })

  it('given no default config, when resolved, then the remote config is returned', async () => {
    const result = await resolve({ loadRemoteConfig: createLoader({ a: 'remote' }) })

    expect(result).toEqual({ config: { a: 'remote' }, source: 'remote' })
  })
})

describe('resolveConfig merging', () => {
  it('given overlapping keys, when resolved, then remote values win and other defaults are kept', async () => {
    const defaultConfig = { a: 'default', b: 'default' }

    const result = await resolveConfig({ defaultConfig, loadRemoteConfig: createLoader({ a: 'remote' }) })

    expect(result).toEqual({ config: { a: 'remote', b: 'default' }, source: 'remote' })
  })

  it('given an empty remote file, when resolved, then the default config is kept', async () => {
    const result = await resolveConfig({ defaultConfig: { a: 'default' }, loadRemoteConfig: loadNullConfig })

    expect(result).toEqual({ config: { a: 'default' }, source: 'remote' })
  })
})

describe('resolveConfigPayload without merging', () => {
  it('given a default config and a remote payload, when resolved, then only the payload is returned', async () => {
    const defaultConfig = { a: 'default', b: 'default' }

    const result = await resolveConfigPayload({ defaultConfig, loadRemoteConfig: createLoader({ a: 'remote' }) })

    expect(result).toEqual({ config: { a: 'remote' }, source: 'remote' })
  })

  it('given an empty remote file, when resolved, then the payload is empty', async () => {
    const result = await resolveConfigPayload({ defaultConfig: { a: 'default' }, loadRemoteConfig: loadNullConfig })

    expect(result).toEqual({ config: {}, source: 'remote' })
  })
})
