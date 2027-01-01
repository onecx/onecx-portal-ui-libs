/**
 * The test environment that will be used for testing.
 * The default environment in Vitest is a Node.js environment.
 * If you are building a web app, you can use a browser-like environment through jsdom instead.
 *
 * @vitest-environment jsdom
 */
import { firstValueFrom } from 'rxjs'
import { DynamicTranslationService, TranslationContext } from './dynamic-translation.service'
import { DynamicTranslationsMessageType } from '../topics/dynamic-translations/v1/dynamic-translations.model'
import { ensureProperty, FakeTopic } from '@onecx/accelerator'
import { ShellCapability } from '../models/shell-capability.model'
// Make the real semver module spy-able. The default CJS-namespace that
// `import * as semver` re-exports has read-only props, so
// `vitest.spyOn(semver, 'satisfies')` throws "Cannot redefine property". Re-spread
// the real module with `__esModule: true` so it is treated as an ESM default whose
// props are writable, while the real semver functions are preserved for the source.
vi.mock('semver', async () => {
  const actual = await vi.importActual<typeof import('semver')>('semver')
  return { ...actual, __esModule: true }
})
import * as semver from 'semver'
import { LIB_NAME } from '../../version'

describe('DynamicTranslationService', () => {
  let service: DynamicTranslationService
  let global: typeof globalThis & Record<typeof LIB_NAME, { dynamicTranslationsCache: Record<string, any> }>

  beforeEach(() => {
    service = new DynamicTranslationService()
    service.dynamicTranslationsTopic$ = FakeTopic.create()
    global = ensureProperty(globalThis, [LIB_NAME, 'dynamicTranslationsCache'], {})
    // Clear the cache to ensure clean state for each test
    global[LIB_NAME].dynamicTranslationsCache = {}
    window['onecx-shell-capabilities'] = [ShellCapability.DYNAMIC_TRANSLATIONS_TOPIC]
  })

  afterEach(() => {
    service.destroy()
  })

  describe('getTranslations', () => {
    it('should return cached translations immediately', async () => {
      global[LIB_NAME].dynamicTranslationsCache['en'] = {
        common: { undefined: { hello: 'Hello', goodbye: 'Goodbye' } },
      }

      const result = service.getTranslations('en', [{ name: 'common' }])
      const value = await firstValueFrom(result)

      expect(value).toEqual({
        common: { hello: 'Hello', goodbye: 'Goodbye' },
      })
    })

    it('should skip contexts with null value (no translations exist)', async () => {
      global[LIB_NAME].dynamicTranslationsCache['en'] = {
        common: { undefined: { hello: 'Hello' } },
        missing: { undefined: null },
      }

      const result = service.getTranslations('en', [{ name: 'common' }, { name: 'missing' }])
      const value = await firstValueFrom(result)

      expect(value).toEqual({ common: { hello: 'Hello' } })
    })

    it('should handle invalid semantic versions', async () => {
      global[LIB_NAME].dynamicTranslationsCache['en'] = {
        context1: {
          '1.0.0': { key1: 'value1.0.0' },
        },
      }

      const contexts: TranslationContext[] = [{ name: 'context1', version: 'invalid' }]

      const resultPromise = firstValueFrom(service.getTranslations('en', contexts))

      setTimeout(() => {
        global[LIB_NAME].dynamicTranslationsCache['en']['context1']['invalid'] = { key1: 'valueInvalid' }
        service.dynamicTranslationsTopic$.publish({
          type: DynamicTranslationsMessageType.RECEIVED,
        })
      }, 10)

      const result = await resultPromise
      expect(result).toEqual({ 'context1@invalid': { key1: 'valueInvalid' } })
    })

    it('should handle comparisons with invalid versions', async () => {
      global[LIB_NAME].dynamicTranslationsCache['en'] = {
        context1: {
          invalid: { key1: 'valueInvalid' },
          '1.0.0': { key1: 'value1.0.0' },
        },
      }

      const contexts: TranslationContext[] = [{ name: 'context1', version: '^1.0.0' }]

      const result = await firstValueFrom(service.getTranslations('en', contexts))
      expect(result).toEqual({ 'context1@^1.0.0': { key1: 'value1.0.0' } })
    })

    it('should handle null translations in cache by returning first non-null match', async () => {
      global[LIB_NAME].dynamicTranslationsCache['en'] = {
        context1: {
          '1.0.0': null,
          '1.1.0': { key1: 'value1.1.0' },
        },
      }

      const contexts: TranslationContext[] = [{ name: 'context1', version: '^1.0.0' }]

      const result = await firstValueFrom(service.getTranslations('en', contexts))
      expect(result).toEqual({ 'context1@^1.0.0': { key1: 'value1.1.0' } })
    })

    it('should return empty when all matching versions are null', async () => {
      global[LIB_NAME].dynamicTranslationsCache['en'] = {
        context1: {
          '1.0.0': null,
          '1.1.0': null,
        },
      }

      const contexts: TranslationContext[] = [{ name: 'context1', version: '^1.0.0' }]

      const result = await firstValueFrom(service.getTranslations('en', contexts))
      expect(result).toEqual({})
    })

    it('should handle context key without version', async () => {
      global[LIB_NAME].dynamicTranslationsCache['en'] = {
        context1: { undefined: { key1: 'value1' } },
      }

      const contexts: TranslationContext[] = [{ name: 'context1' }]

      const result = await firstValueFrom(service.getTranslations('en', contexts))
      expect(result).toEqual({ context1: { key1: 'value1' } })
    })

    it('should handle version parsing errors gracefully', async () => {
      global[LIB_NAME].dynamicTranslationsCache['en'] = {
        context1: {
          'not-a-version': { key1: 'value1' },
        },
      }

      const contexts: TranslationContext[] = [{ name: 'context1', version: '^1.0.0' }]

      const resultPromise = firstValueFrom(service.getTranslations('en', contexts))

      setTimeout(() => {
        global[LIB_NAME].dynamicTranslationsCache['en']['context1']['^1.0.0'] = { key1: 'value2' }
        service.dynamicTranslationsTopic$.publish({
          type: DynamicTranslationsMessageType.RECEIVED,
        })
      }, 10)

      const result = await resultPromise
      expect(result).toEqual({ 'context1@^1.0.0': { key1: 'value2' } })
    })

    it('should handle unparseable version in range', async () => {
      global[LIB_NAME].dynamicTranslationsCache['en'] = {
        context1: {
          '1.0.0': { key1: 'value1.0.0' },
        },
      }

      const contexts: TranslationContext[] = [{ name: 'context1', version: '^not-a-version' }]

      const resultPromise = firstValueFrom(service.getTranslations('en', contexts))

      setTimeout(() => {
        global[LIB_NAME].dynamicTranslationsCache['en']['context1']['^not-a-version'] = { key1: 'value' }
        service.dynamicTranslationsTopic$.publish({
          type: DynamicTranslationsMessageType.RECEIVED,
        })
      }, 10)

      const result = await resultPromise
      expect(result).toEqual({ 'context1@^not-a-version': { key1: 'value' } })
    })

    it('should handle invalid available version format in range matching', async () => {
      global[LIB_NAME].dynamicTranslationsCache['en'] = {
        context1: {
          'invalid-format': { key1: 'valueInvalid' },
          '1.0.0': { key1: 'value1.0.0' },
        },
      }

      const contexts: TranslationContext[] = [{ name: 'context1', version: '^1.0.0' }]

      const result = await firstValueFrom(service.getTranslations('en', contexts))
      expect(result).toEqual({ 'context1@^1.0.0': { key1: 'value1.0.0' } })
    })

    it('should handle invalid version in >= range', async () => {
      global[LIB_NAME].dynamicTranslationsCache['en'] = {
        context1: {
          '1.0.0': { key1: 'value1.0.0' },
        },
      }

      const contexts: TranslationContext[] = [{ name: 'context1', version: '>=invalid' }]

      const resultPromise = firstValueFrom(service.getTranslations('en', contexts))

      setTimeout(() => {
        global[LIB_NAME].dynamicTranslationsCache['en']['context1']['>=invalid'] = { key1: 'value' }
        service.dynamicTranslationsTopic$.publish({
          type: DynamicTranslationsMessageType.RECEIVED,
        })
      }, 10)

      const result = await resultPromise
      expect(result).toEqual({ 'context1@>=invalid': { key1: 'value' } })
    })

    it('should handle invalid version in > range', async () => {
      global[LIB_NAME].dynamicTranslationsCache['en'] = {
        context1: {
          '1.0.0': { key1: 'value1.0.0' },
        },
      }

      const contexts: TranslationContext[] = [{ name: 'context1', version: '>invalid' }]

      const resultPromise = firstValueFrom(service.getTranslations('en', contexts))

      setTimeout(() => {
        global[LIB_NAME].dynamicTranslationsCache['en']['context1']['>invalid'] = { key1: 'value' }
        service.dynamicTranslationsTopic$.publish({
          type: DynamicTranslationsMessageType.RECEIVED,
        })
      }, 10)

      const result = await resultPromise
      expect(result).toEqual({ 'context1@>invalid': { key1: 'value' } })
    })

    it('should handle invalid version in <= range', async () => {
      global[LIB_NAME].dynamicTranslationsCache['en'] = {
        context1: {
          '1.0.0': { key1: 'value1.0.0' },
        },
      }

      const contexts: TranslationContext[] = [{ name: 'context1', version: '<=invalid' }]

      const resultPromise = firstValueFrom(service.getTranslations('en', contexts))

      setTimeout(() => {
        global[LIB_NAME].dynamicTranslationsCache['en']['context1']['<=invalid'] = { key1: 'value' }
        service.dynamicTranslationsTopic$.publish({
          type: DynamicTranslationsMessageType.RECEIVED,
        })
      }, 10)

      const result = await resultPromise
      expect(result).toEqual({ 'context1@<=invalid': { key1: 'value' } })
    })

    it('should handle invalid version in < range', async () => {
      global[LIB_NAME].dynamicTranslationsCache['en'] = {
        context1: {
          '1.0.0': { key1: 'value1.0.0' },
        },
      }

      const contexts: TranslationContext[] = [{ name: 'context1', version: '<invalid' }]

      const resultPromise = firstValueFrom(service.getTranslations('en', contexts))

      setTimeout(() => {
        global[LIB_NAME].dynamicTranslationsCache['en']['context1']['<invalid'] = { key1: 'value' }
        service.dynamicTranslationsTopic$.publish({
          type: DynamicTranslationsMessageType.RECEIVED,
        })
      }, 10)

      const result = await resultPromise
      expect(result).toEqual({ 'context1@<invalid': { key1: 'value' } })
    })

    it('should handle invalid version in ~ range', async () => {
      global[LIB_NAME].dynamicTranslationsCache['en'] = {
        context1: {
          '1.0.0': { key1: 'value1.0.0' },
        },
      }

      const contexts: TranslationContext[] = [{ name: 'context1', version: '~invalid' }]

      const resultPromise = firstValueFrom(service.getTranslations('en', contexts))

      setTimeout(() => {
        global[LIB_NAME].dynamicTranslationsCache['en']['context1']['~invalid'] = { key1: 'value' }
        service.dynamicTranslationsTopic$.publish({
          type: DynamicTranslationsMessageType.RECEIVED,
        })
      }, 10)

      const result = await resultPromise
      expect(result).toEqual({ 'context1@~invalid': { key1: 'value' } })
    })

    it('should handle checkForNullTranslations finding null', async () => {
      global[LIB_NAME].dynamicTranslationsCache['en'] = {
        context1: {
          '1.0.0': null,
        },
      }

      const contexts: TranslationContext[] = [{ name: 'context1', version: 'some-unknown-version' }]

      const result = await firstValueFrom(service.getTranslations('en', contexts))
      expect(result).toEqual({})
    })

    it('should handle version comparison with invalid versions gracefully', async () => {
      global[LIB_NAME].dynamicTranslationsCache['en'] = {
        context1: {
          'invalid-version': { key1: 'valueInvalid' },
          'not.valid.0': { key2: 'valueNotValid' },
          '1.0.0': { key1: 'value1.0.0' },
          '2.invalid': { key3: 'value2Invalid' },
        },
      }

      const contexts: TranslationContext[] = [{ name: 'context1', version: '^1.0.0' }]

      const result = await firstValueFrom(service.getTranslations('en', contexts))
      expect(result).toEqual({ 'context1@^1.0.0': { key1: 'value1.0.0' } })
    })

    it('should handle invalid version format (not 3 parts) in available version', async () => {
      global[LIB_NAME].dynamicTranslationsCache['en'] = {
        context1: {
          '1.0': { key1: 'value1.0' },
          '1.0.0.0': { key2: 'value1.0.0.0' },
          '1.0.0': { key1: 'value1.0.0' },
        },
      }

      const contexts: TranslationContext[] = [{ name: 'context1', version: '^1.0.0' }]

      const result = await firstValueFrom(service.getTranslations('en', contexts))
      expect(result).toEqual({ 'context1@^1.0.0': { key1: 'value1.0.0' } })
    })

    it('should handle invalid semantic version in requested range', async () => {
      global[LIB_NAME].dynamicTranslationsCache['en'] = {
        context1: {
          '1.0.0': { key1: 'value1.0.0' },
        },
      }

      const contexts: TranslationContext[] = [{ name: 'context1', version: '^abc.def.ghi' }]

      const resultPromise = firstValueFrom(service.getTranslations('en', contexts))

      setTimeout(() => {
        global[LIB_NAME].dynamicTranslationsCache['en']['context1']['^abc.def.ghi'] = { key1: 'valueInvalid' }
        service.dynamicTranslationsTopic$.publish({
          type: DynamicTranslationsMessageType.RECEIVED,
        })
      }, 10)

      const result = await resultPromise
      expect(result).toEqual({ 'context1@^abc.def.ghi': { key1: 'valueInvalid' } })
    })

    it('should handle comparison of two invalid versions', async () => {
      global[LIB_NAME].dynamicTranslationsCache['en'] = {
        context1: {
          abc: { key1: 'valueAbc' },
          def: { key1: 'valueDef' },
          '1.0.0': { key1: 'value1.0.0' },
        },
      }

      const contexts: TranslationContext[] = [{ name: 'context1', version: '^1.0.0' }]

      const result = await firstValueFrom(service.getTranslations('en', contexts))
      expect(result).toEqual({ 'context1@^1.0.0': { key1: 'value1.0.0' } })
    })

    it('should handle invalid available version format when matching range', async () => {
      global[LIB_NAME].dynamicTranslationsCache['en'] = {
        context1: {
          'not-a-version': { key1: 'valueInvalid' },
          '1.0.0': { key1: 'value1.0.0' },
        },
      }

      const contexts: TranslationContext[] = [{ name: 'context1', version: '^1.0.0' }]

      const result = await firstValueFrom(service.getTranslations('en', contexts))
      expect(result).toEqual({ 'context1@^1.0.0': { key1: 'value1.0.0' } })
    })

    it('should handle mix of valid and invalid versions in cache', async () => {
      global[LIB_NAME].dynamicTranslationsCache['en'] = {
        context1: {
          '1.a.0': { key1: 'invalid1' },
          'x.y.z': { key1: 'invalid2' },
          '1.0.0': { key1: 'value1.0.0' },
          '1.1.0': { key1: 'value1.1.0' },
        },
      }

      const contexts: TranslationContext[] = [{ name: 'context1', version: '>=1.0.0' }]

      const result = await firstValueFrom(service.getTranslations('en', contexts))
      expect(result).toEqual({ 'context1@>=1.0.0': { key1: 'value1.1.0' } })
    })

    it('should skip unsafe contexts before processing', async () => {
      window['onecx-shell-capabilities'] = []

      const result = await firstValueFrom(
        service.getTranslations('en', [{ name: 'common' }, { name: '__proto__', version: '1.0.0' }])
      )

      expect(result).toEqual({
        common: {},
      })
    })

    it('should return undefined from getContextCache for unsafe keys', () => {
      const unsafeLocaleResult = (service as any).getContextCache('__proto__', 'common')
      const unsafeContextResult = (service as any).getContextCache('en', 'constructor')

      expect(unsafeLocaleResult).toBeUndefined()
      expect(unsafeContextResult).toBeUndefined()
    })

    it('should handle thrown errors in satisfiesVersion and skip unsafe request keys', () => {
      const satisfiesSpy = vi.spyOn(semver, 'satisfies').mockImplementation(() => {
        throw new Error('forced semver failure')
      })

      const versionResult = (service as any).satisfiesVersion('1.0.0', '^1.0.0')
      expect(versionResult).toBe(false)
      satisfiesSpy.mockRestore()

      const cache = { en: {} } as Record<string, Record<string, Record<string, unknown> | undefined>>
      ;(service as any).markContextsAsRequested(cache, 'en', [
        { name: '__proto__', version: '1.0.0' },
        { name: 'safe' },
      ])

      expect(Object.hasOwn(cache['en'], '__proto__')).toBe(false)
      expect(cache['en']?.['safe']).toEqual({ undefined: undefined })
    })
  })
})
