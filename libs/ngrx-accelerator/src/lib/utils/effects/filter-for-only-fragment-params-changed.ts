import { Router, RoutesRecognized } from '@angular/router'
import { RouterNavigatedAction } from '@ngrx/router-store'
import { filter, map, MonoTypeOperatorFunction, withLatestFrom } from 'rxjs'

/**
 * Emits a `RouterNavigatedAction` only when the URL path changed, comparing both sides
 * without the fragment.
 *
 * Lets a list reload on navigation without reloading it again when only the search
 * criteria in the fragment changed, since such a navigation is dropped. A navigation
 * that changes the path is emitted whatever the fragment does.
 *
 * @param router the router whose previous state is compared
 */
export function filterOutOnlyFragmentParamsChanged<A extends RouterNavigatedAction>(
  router: Router
): MonoTypeOperatorFunction<A> {
  return (source) => {
    return source.pipe(
      withLatestFrom(
        router.events.pipe(
          filter((e) => e instanceof RoutesRecognized),
          map(() => router.routerState)
        )
      ),
      filter(([action, previousRouterState]) => {
        const previousPath = previousRouterState.snapshot.url.split('#')[0]
        const currentPath = action.payload.event.urlAfterRedirects.split('#')[0]
        return previousPath !== currentPath
      }),
      map(([action]) => action)
    )
  }
}
