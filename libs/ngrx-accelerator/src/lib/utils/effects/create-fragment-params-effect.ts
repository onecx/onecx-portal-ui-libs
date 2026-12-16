import { Router, ActivatedRoute } from '@angular/router'
import { Actions, createEffect, ofType } from '@ngrx/effects'
import { concatLatestFrom } from '@ngrx/operators'
import { ActionCreator, Creator } from '@ngrx/store'
import { tap } from 'rxjs'
import { getFragmentPrefix, parseFragmentParams } from './fragment-params'

function getUrlParams(searchParam: Record<string, any>): string {
  return new URLSearchParams(
    Object.entries(searchParam)
      .filter(([, value]) => value !== null && value !== undefined)
      .flatMap(([key, value]) => (Array.isArray(value) ? value.map((x) => [key, String(x)]) : [[key, String(value)]]))
  ).toString()
}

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
