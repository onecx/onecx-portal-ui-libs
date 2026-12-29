import { RouterNavigatedAction } from '@ngrx/router-store'
import { Router, RoutesRecognized } from '@angular/router'
import { ZodType } from 'zod'
import { MonoTypeOperatorFunction, filter, withLatestFrom, map } from 'rxjs'
import equal from 'fast-deep-equal'
import { parseFragmentParams } from './fragment-params'

/**
 * Emits a `RouterNavigatedAction` only when the fragment params changed.
 *
 * Compares the params of the previous route with those of the action, both parsed
 * with the same rules as `createFragmentParamsEffect`: a key that appears once is a
 * `string`, a repeated key a `string[]`.
 *
 * When either side fails `fragmentParamsTypeDef.safeParse`, the action is dropped
 * without an error, so a schema that accepts only `string` silently ignores a
 * repeated key. Use a union such as `z.union([z.string(), z.array(z.string())])`
 * for a multi-value criterion.
 *
 * @param router the router whose previous state is compared
 * @param fragmentParamsTypeDef the Zod type both sides of the comparison must satisfy
 * @param allowEmptyFragmentParamsList when true, a navigation with no params at all is emitted
 */
export function filterOutFragmentParamsHaveNotChanged<A extends RouterNavigatedAction>(
  router: Router,
  fragmentParamsTypeDef: ZodType,
  allowEmptyFragmentParamsList = false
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
        const currentFragmentParams = getFragmentParams(previousRouterState.snapshot.root.fragment || '')
        const actionFragmentParams = getFragmentParams(action.payload.routerState.root.fragment || '')
        if (!allowEmptyFragmentParamsList && Object.keys(actionFragmentParams).length === 0) {
          return false
        }
        const currentResult = fragmentParamsTypeDef.safeParse(currentFragmentParams)
        const actionResult = fragmentParamsTypeDef.safeParse(actionFragmentParams)
        if (actionResult.success && currentResult.success) {
          const actionParams = actionResult.data
          const currentParams = currentResult.data
          if (
            allowEmptyFragmentParamsList &&
            Object.keys(actionParams as Record<string, unknown>).length === 0 &&
            Object.keys(currentParams as Record<string, unknown>).length === 0
          ) {
            return true
          }
          return !equal(actionParams, currentParams)
        }
        return false
      }),
      map(([action]) => action)
    )
  }
}

function getFragmentParams(fragment: string): Record<string, string | string[]> {
  return parseFragmentParams(fragment)
}
