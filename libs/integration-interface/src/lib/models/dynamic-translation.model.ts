/**
 * Describes a translation namespace that should be resolved for a locale.
 */
export interface TranslationContext {
  /** Translation namespace (for example `common` or `app`). */
  name: string
  /**
   * Optional concrete semantic version.
   *
   * Example: `1.2.3`.
   */
  version?: string
}

export interface CachedVersion {
  value: Record<string, unknown> | null | undefined
  version: string
}

/**
 * Global cache shape for dynamic translations.
 *
 * Keys are organized as locale -> context name -> version.
 */
export interface DynamicTranslationsCache {
  [locale: string]: {
    [contextName: string]: {
      [version: string]: Record<string, unknown> | null | undefined
    }
  }
}
