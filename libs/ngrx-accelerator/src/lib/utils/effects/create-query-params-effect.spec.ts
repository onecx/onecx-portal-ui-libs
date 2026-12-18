import { Subject, of, firstValueFrom } from 'rxjs'
import { Actions } from '@ngrx/effects'
import { createQueryParamsEffect } from './create-query-params-effect'

/** Shared harness: one action per test, plus the navigation the effect is expected to perform. */
function setup(queryParams: Record<string, any>, reducerImpl: (state: any, action: any) => any = (state) => state) {
  const router = { navigate: jest.fn() } as any
  const actionsSubject = new Subject<any>()
  const actions$ = new Actions(actionsSubject.asObservable())
  const actionType = 'TEST'
  const activatedRoute = { queryParams: of(queryParams) } as any
  const reducer = jest.fn().mockImplementation(reducerImpl)

  const effect$ = createQueryParamsEffect(actions$, actionType as any, router, activatedRoute, reducer)
  const navigated = firstValueFrom(effect$)

  return {
    router,
    reducer,
    activatedRoute,
    async dispatch() {
      actionsSubject.next({ type: actionType })
      await navigated
    },
  }
}

/** The navigation options of the navigation under test. */
function navigationOptions(harness: ReturnType<typeof setup>): Record<string, any> {
  expect(harness.router.navigate).toHaveBeenCalled()
  const [navigation] = harness.router.navigate.mock.calls[0]
  expect(navigation).toEqual([])
  return harness.router.navigate.mock.calls[0][1] as Record<string, any>
}

describe('createQueryParamsEffect', () => {
  beforeEach(() => jest.clearAllMocks())

  it('given the current query params, when the action arrives, then the params from the reducer are written', async () => {
    const harness = setup({ page: 1, filter: 'active' }, (state, _action) => ({ ...state, page: 2 }))

    await harness.dispatch()

    expect(harness.reducer).toHaveBeenCalledWith({ page: 1, filter: 'active' }, { type: 'TEST' })
    expect(navigationOptions(harness).queryParams).toEqual({ page: 1, filter: 'active', page: 2 })
  })

  it('given the action, when the reducer returns new params, then the navigation replaces the URL and reloads', async () => {
    const harness = setup({ page: 1 }, () => ({ page: 2 }))

    await harness.dispatch()

    const [, options] = harness.router.navigate.mock.calls[0]
    expect(options).toEqual(
      expect.objectContaining({
        queryParams: { page: 2 },
        replaceUrl: true,
        onSameUrlNavigation: 'reload',
        relativeTo: harness.activatedRoute,
      })
    )
  })
})
