import { Router, ActivatedRoute } from '@angular/router'
import { Actions, createEffect, ofType } from '@ngrx/effects'
import { concatLatestFrom } from '@ngrx/operators'
import { ActionCreator, Creator } from '@ngrx/store'
import { tap } from 'rxjs'
import { getFragmentPrefix, parseFragmentParams } from './fragment-params'

const hasValue = (value: unknown): boolean => value !== null && value !== undefined

function getUrlParams(searchParam: Record<string, any>): string {
  return new URLSearchParams(
    Object.entries(searchParam)
      .filter(([, value]) => hasValue(value))
      .flatMap(([key, value]) =>
        Array.isArray(value) ? value.filter(hasValue).map((x) => [key, String(x)]) : [[key, String(value)]]
      )
  ).toString()
}

/**
 * Writes the criteria of `actionType` into the URL fragment as `<prefix>?a=b&c=d`.
 *
 * On each `actionType` action the effect reads the current fragment, hands the params
 * after the first `?` to `reducer`, and navigates to the returned record with
 * `replaceUrl: true`. A fragment without `?` is used as the prefix with no params.
 * Keys whose value is `null` or `undefined` are omitted from the fragment, and an
 * array value is written as repeated keys (`status=A&status=B`). `null` and `undefined`
 * elements of an array are omitted too, so `['a', null]` writes `key=a` and an array
 * made only of `null`/`undefined` elements writes no key at all.
 *
 * A key that appears once reads back as a `string` and a repeated key as a `string[]`,
 * so the reducer must accept both shapes; see the ngrx-utilities migration guide.
 *
 * @param actions$ the actions stream to react to
 * @param actionType the action creator whose actions write the criteria
 * @param router the router used for the navigation
 * @param activatedRoute the route whose fragment is read and written
 * @param reducer maps the current params and the action to the params to write
 */
export function createFragmentParamsEffect<AC extends ActionCreator<string, Creator>>(
  actions$: Actions,
  actionType: AC,
  router: Router,
  activatedRoute: ActivatedRoute,
  reducer: (state: Record<string, any>, action: ReturnType<AC>) => Record<string, any>
) {
  return createEffect(
    () => {
      return actions$.pipe(
        ofType(actionType),
        concatLatestFrom(() => activatedRoute.fragment),
        tap(([action, fragment]) => {
          if (!fragment) return
          // sample fragment: search?sort=asc&filter=active
          const fragmentPrefix = getFragmentPrefix(fragment)
          const fragmentParams = parseFragmentParams(fragment)
          const searchParamFromReducer = reducer(fragmentParams, action)
          const formattedFragmentParams = getUrlParams(searchParamFromReducer)

          router.navigate([], {
            relativeTo: activatedRoute,
            fragment: fragmentPrefix + formattedFragmentParams,
            replaceUrl: true,
            onSameUrlNavigation: 'reload',
          })
        })
      )
    },
    { dispatch: false }
  )
}
