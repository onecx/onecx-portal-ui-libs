import i18next, { type BackendModule, type i18n } from 'i18next'
import { getTranslationPathFromMeta, registerPortalPageTranslations } from './translationResources'

const META_URL = 'https://h/app/main.js'
const LOAD_PATH = 'https://h/app/onecx-react-utils/assets/i18n/{{lng}}.json'

function backend(): BackendModule {
  return { type: 'backend', init: () => undefined, read: (_language, _namespace, callback) => callback(null, {}) }
}

async function initialized(instance: i18n): Promise<i18n> {
  await instance.init({ lng: 'en' })
  return instance
}

describe('getTranslationPathFromMeta', () => {
  it('given a module URL, when no path is passed, then the default folder next to the module is returned', () => {
    expect(getTranslationPathFromMeta(META_URL)).toBe('https://h/app/assets/i18n/')
  })

  it('given a path without trailing slash, when the path is built, then a slash is added', () => {
    expect(getTranslationPathFromMeta(META_URL, 'custom/i18n')).toBe('https://h/app/custom/i18n/')
  })

  it.each([undefined, 'file:///app/main.js'])('given the URL %s, when the path is built, then it throws', (url) => {
    expect(() => getTranslationPathFromMeta(url)).toThrow(
      'Cannot construct translation path from local file path. Ensure import.meta.url is available in the bundler.'
    )
  })
})

describe('registerPortalPageTranslations', () => {
  it('given an instance without backend options, when registered, then the load path is set', () => {
    const instance = i18next.createInstance()

    registerPortalPageTranslations(instance, META_URL)

    expect(instance.options.backend).toStrictEqual({ loadPath: LOAD_PATH })
  })

  it('given a custom path, when registered, then the load path uses it', () => {
    const instance = i18next.createInstance()

    registerPortalPageTranslations(instance, META_URL, 'i18n')

    expect(instance.options.backend).toStrictEqual({ loadPath: 'https://h/app/i18n/{{lng}}.json' })
  })

  it('given existing backend options, when registered, then only the load path is replaced', () => {
    const instance = i18next.createInstance()
    instance.options.backend = { loadPath: 'old', queryStringParams: { v: '1' } }

    registerPortalPageTranslations(instance, META_URL)

    expect(instance.options.backend).toStrictEqual({ loadPath: LOAD_PATH, queryStringParams: { v: '1' } })
  })

  it('given a connected backend, when registered, then the backend gets the same options', async () => {
    const connected = { ...backend(), options: {} }
    const instance = await initialized(i18next.createInstance().use(connected))

    registerPortalPageTranslations(instance, META_URL)

    expect(connected.options).toStrictEqual({ loadPath: LOAD_PATH })
  })

  it('given an initialized instance without backend, when registered, then the load path is set', async () => {
    const instance = await initialized(i18next.createInstance())

    registerPortalPageTranslations(instance, META_URL)

    expect(instance.options.backend).toStrictEqual({ loadPath: LOAD_PATH })
  })

  it.each([undefined, 'file:///app/main.js'])(
    'given the URL %s, when registered, then the backend options stay as they are',
    (url) => {
      const instance = i18next.createInstance()
      instance.options.backend = { loadPath: 'old' }

      registerPortalPageTranslations(instance, url)

      expect(instance.options.backend).toStrictEqual({ loadPath: 'old' })
    }
  )
})
