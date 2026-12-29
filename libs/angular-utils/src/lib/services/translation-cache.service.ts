import { Injectable, OnDestroy } from '@angular/core'
import { Observable, catchError, filter, first, map, of, tap } from 'rxjs'
import { Topic, ensureProperty } from '@onecx/accelerator'
import { createLogger } from '../utils/logger.utils'

const logger = createLogger('TranslationCacheService')

// This topic is defined here and not in integration-interface, because
// it is not used as framework independent integration but for improving
// angular specific things
class TranslationCacheTopic extends Topic<string> {
  constructor() {
    super('translationCache', 2)
  }
}

// Reserved failure marker key: a translation file that failed to load is stored in
// the shared translation cache as `{ __onecxTranslationLoadFailed: true }` instead of
// being deleted, so no app on the page requests the missing file again until the page
// is reloaded.
//
// The key is a contract between apps on the same page and must not be renamed. It is
// an object rather than a scalar so that apps bundling an older library version, which
// treat any truthy cache entry as a loaded translation table, read the marker as a
// table that has no real translation keys.
/**
 * Reserved key of the failure marker stored in the page-wide translation cache
 * (`window.onecxTranslations`) for a translation file that failed to load.
 *
 * Exported so that all bundles on the same page share one definition instead of
 * hardcoding the literal. The value is part of the page-wide cache contract
 * (ADR 0001) between apps running this `@onecx/angular-utils` version and
 * must never change or be renamed.
 */
export const FAILURE_MARKER_KEY = '__onecxTranslationLoadFailed'

/**
 * Checks whether a `window.onecxTranslations` cache entry is the failure marker
 * written for a translation file that failed to load.
 *
 * @param entry the cache entry to check, possibly `null` (in-flight) or `undefined` (not requested)
 * @returns `true` if the entry is the failure marker, `false` otherwise
 */
export const isFailureMarker = (entry: any): boolean => entry?.[FAILURE_MARKER_KEY] === true

declare global {
  interface Window {
    onecxTranslations: Record<string, any>
  }
}

@Injectable({ providedIn: 'root' })
export class TranslationCacheService implements OnDestroy {
  private _translationTopic$: TranslationCacheTopic | undefined
  get translationTopic$() {
    this._translationTopic$ ??= new TranslationCacheTopic()
    return this._translationTopic$
  }
  set translationTopic$(source: TranslationCacheTopic) {
    this._translationTopic$ = source
  }
  constructor() {
    ensureProperty(globalThis, ['onecxTranslations'], {})
  }
  ngOnDestroy(): void {
    this._translationTopic$?.destroy()
  }

  /**
   * Retrieves a translation file from the cache or fetches it if not available.
   *
   * This method checks if the translation file is already cached in `window['onecxTranslations']`.
   * If it is, it returns the cached version. If not, it calls the provided `cacheMissFunction`
   * to fetch the translation file and caches it for future use.
   *
   * If the requested translation file is null, it waits for the translation topic to be published by a different application.
   *
   * If the translation file previously failed to load, the cache entry is a failure marker
   * (`{ __onecxTranslationLoadFailed: true }`): requests for the URL then immediately return
   * an empty translation set without issuing a request, until the page is reloaded.
   *
   * In case of failed load, it logs an error, writes the failure marker to the cache, and publishes the URL to notify other subscribers about the failure.
   * Callers already waiting for the URL finish with an empty translation set.
   * @param url
   * @param cacheMissFunction
   * @returns
   */
  getTranslationFile(url: string, cacheMissFunction: () => Observable<any>): Observable<any> {
    if (isFailureMarker(window['onecxTranslations'][url])) {
      return of({})
    }

    if (window['onecxTranslations'][url]) {
      return of(window['onecxTranslations'][url])
    }

    if (window['onecxTranslations'][url] === null) {
      return this.translationTopic$.pipe(
        filter((messageUrl) => messageUrl === url),
        map(() => (isFailureMarker(window['onecxTranslations'][url]) ? {} : (window['onecxTranslations'][url] ?? {}))),
        first()
      )
    }

    window['onecxTranslations'][url] = null
    return cacheMissFunction().pipe(
      tap((t) => {
        window['onecxTranslations'][url] = t
        this.translationTopic$.publish(url)
      }),
      map(() => window['onecxTranslations'][url]),
      catchError(() => {
        logger.error(`Failed to load translation file: ${url}`)
        window['onecxTranslations'][url] = { [FAILURE_MARKER_KEY]: true }
        this.translationTopic$.publish(url)
        return of({})
      }),
      first()
    )
  }
}
