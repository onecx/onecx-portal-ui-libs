import { firstValueFrom, of } from 'rxjs'
import { RoutesRecognized } from '@angular/router'
import { RouterNavigatedAction } from '@ngrx/router-store'
import { filterOutOnlyQueryParamsChanged } from './filter-for-only-query-params-changed'

const MOCK_ROUTER_NAVIGATED = 'MOCK_ROUTER_NAVIGATED'
const MOCK_ACTION: RouterNavigatedAction = {
  type: MOCK_ROUTER_NAVIGATED,
  payload: { event: { urlAfterRedirects: '/list?page=2' } },
} as any

/** A router whose current URL path is `previousPath` (the query string is stripped before comparing). */
function routerAt(previousPath: string) {
  return {
    events: of(new RoutesRecognized(0, '/', '/', {} as any)),
    routerState: { snapshot: { url: previousPath } },
  } as any
}

describe('filterOutOnlyQueryParamsChanged', () => {
  it('given the path changed, when an action arrives, then the action is emitted', async () => {
    const router = routerAt('/other?page=1')

    const action = await firstValueFrom(of(MOCK_ACTION).pipe(filterOutOnlyQueryParamsChanged(router)))

    expect(action).toEqual(MOCK_ACTION)
  })

  it('given only the query params changed, when an action arrives, then the action is filtered', async () => {
    const router = routerAt('/list?page=1')

    const emitted: unknown[] = []
    await of(MOCK_ACTION)
      .pipe(filterOutOnlyQueryParamsChanged(router))
      .forEach((a) => emitted.push(a))

    expect(emitted).toHaveLength(0)
  })
})
