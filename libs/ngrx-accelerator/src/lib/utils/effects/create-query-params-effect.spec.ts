import { TestBed } from '@angular/core/testing'
import { ActivatedRoute, provideRouter, Router } from '@angular/router'
import { Actions, getEffectsMetadata } from '@ngrx/effects'
import { provideMockActions } from '@ngrx/effects/testing'
import { Action, createAction, props } from '@ngrx/store'
import { Subject, Subscription } from 'rxjs'
import { createQueryParamsEffect } from './create-query-params-effect'

const pageSelected = createAction('[List] Page selected', props<{ page: string }>())
const reloadRequested = createAction('[List] Reload requested')

describe('createQueryParamsEffect', () => {
  let subscription: Subscription

  afterEach(() => subscription.unsubscribe())

  async function setup(url: string) {
    const actions = new Subject<Action>()
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'list', children: [] }]), provideMockActions(() => actions)],
    })
    const router = TestBed.inject(Router)
    await router.navigateByUrl(url)
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true)
    const activatedRoute = TestBed.inject(ActivatedRoute)
    const effect = createQueryParamsEffect(
      TestBed.inject(Actions),
      pageSelected,
      router,
      activatedRoute,
      (params, action) => ({ ...params, page: action.page })
    )
    subscription = effect.subscribe()
    return { actions, router, navigate, activatedRoute, effect }
  }

  function navigationWith(activatedRoute: ActivatedRoute, queryParams: Record<string, string>) {
    return [[], { relativeTo: activatedRoute, queryParams, replaceUrl: true, onSameUrlNavigation: 'reload' }]
  }

  it('given current query params, when the action arrives, then the reducer result replaces them in the URL', async () => {
    const { actions, navigate, activatedRoute } = await setup('/list?page=1&filter=active')

    actions.next(pageSelected({ page: '2' }))

    expect(navigate.mock.calls).toEqual([navigationWith(activatedRoute, { page: '2', filter: 'active' })])
  })

  it('given the query params changed meanwhile, when the action arrives, then the latest ones are reduced', async () => {
    const { actions, router, navigate, activatedRoute } = await setup('/list?filter=active')
    await router.navigateByUrl('/list?filter=done')

    actions.next(pageSelected({ page: '2' }))

    expect(navigate.mock.calls).toEqual([navigationWith(activatedRoute, { page: '2', filter: 'done' })])
  })

  it('given an action of another type, when it arrives, then it does not navigate', async () => {
    const { actions, navigate, activatedRoute } = await setup('/list')
    actions.next(reloadRequested())

    actions.next(pageSelected({ page: '2' }))

    expect(navigate.mock.calls).toEqual([navigationWith(activatedRoute, { page: '2' })])
  })

  it('given the effect, when it is registered, then it dispatches no actions', async () => {
    const { effect } = await setup('/list')

    const metadata = getEffectsMetadata({ effect })

    expect(metadata.effect?.dispatch).toBe(false)
  })
})
