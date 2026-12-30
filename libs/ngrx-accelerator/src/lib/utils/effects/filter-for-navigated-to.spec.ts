import { firstValueFrom, of } from 'rxjs'
import { RouterNavigatedAction } from '@ngrx/router-store'
import { filterForNavigatedTo } from './filter-for-navigated-to'

const MOCK_ROUTER_NAVIGATED = 'MOCK_ROUTER_NAVIGATED'
const MOCK_ACTION: RouterNavigatedAction = {
  type: MOCK_ROUTER_NAVIGATED,
} as any

class ListComponent {}
class OtherComponent {}
class DeepComponent {}

/** A route tree whose root component is `ListComponent` with one child per entry. */
function routerWith(component: any, children: any[] = []) {
  return {
    routerState: { root: { component, children } },
  } as any
}

describe('filterForNavigatedTo', () => {
  it('given the component is the active route, when an action arrives, then the action is emitted', async () => {
    const router = routerWith(ListComponent)

    const action = await firstValueFrom(of(MOCK_ACTION).pipe(filterForNavigatedTo(router, ListComponent)))

    expect(action).toEqual(MOCK_ACTION)
  })

  it('given the component is a child route, when an action arrives, then the action is emitted', async () => {
    const router = routerWith(ListComponent, [{ component: OtherComponent }])

    const action = await firstValueFrom(of(MOCK_ACTION).pipe(filterForNavigatedTo(router, OtherComponent)))

    expect(action).toEqual(MOCK_ACTION)
  })

  it('given the component is a deeply nested route, when an action arrives, then the action is emitted', async () => {
    const router = routerWith(ListComponent, [
      { component: OtherComponent, children: [{ component: DeepComponent, children: [] }] },
    ])

    const action = await firstValueFrom(of(MOCK_ACTION).pipe(filterForNavigatedTo(router, DeepComponent)))

    expect(action).toEqual(MOCK_ACTION)
  })

  it('given another component is active, when an action arrives, then the action is filtered', async () => {
    const router = routerWith(OtherComponent, [{ component: DeepComponent, children: [] }])

    const emitted: unknown[] = []
    await of(MOCK_ACTION)
      .pipe(filterForNavigatedTo(router, ListComponent))
      .forEach((a) => emitted.push(a))

    expect(emitted).toHaveLength(0)
  })

  it('given the route has no children, when an action arrives, then the action is filtered', async () => {
    const router = routerWith(OtherComponent)

    const emitted: unknown[] = []
    await of(MOCK_ACTION)
      .pipe(filterForNavigatedTo(router, ListComponent))
      .forEach((a) => emitted.push(a))

    expect(emitted).toHaveLength(0)
  })
})
