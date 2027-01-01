import { TestBed } from '@angular/core/testing'
import { NavigationEnd, provideRouter, Router, Routes } from '@angular/router'
import { ROUTER_NAVIGATED, RouterNavigatedAction } from '@ngrx/router-store'
import { Subject } from 'rxjs'
import { filterOutOnlyQueryParamsChanged } from './filter-for-only-query-params-changed'

const ROUTES: Routes = [
  { path: 'list', children: [] },
  { path: 'other', children: [] },
  { path: 'legacy', redirectTo: 'list' },
]

function navigatedAction(router: Router, requestedUrl: string): RouterNavigatedAction {
  const routerState = { root: router.routerState.snapshot.root, url: router.url }
  const event = new NavigationEnd(1, requestedUrl, router.url)
  return { type: ROUTER_NAVIGATED, payload: { routerState, event } }
}

async function startOn(url: string) {
  TestBed.configureTestingModule({ providers: [provideRouter(ROUTES)] })
  const router = TestBed.inject(Router)
  await router.navigateByUrl(url)
  return router
}

function apply(router: Router) {
  const actions = new Subject<RouterNavigatedAction>()
  const passed: RouterNavigatedAction[] = []
  actions.pipe(filterOutOnlyQueryParamsChanged(router)).subscribe((a) => passed.push(a))

  async function navigate(url: string) {
    await router.navigateByUrl(url)
    const action = navigatedAction(router, url)
    actions.next(action)
    return action
  }
  return { actions, passed, navigate }
}

async function setup(previousUrl: string) {
  return apply(await startOn(previousUrl))
}

describe('filterOutOnlyQueryParamsChanged', () => {
  it.each([
    ['with the same query params', '/list?page=1', '/other?page=1'],
    ['without query params', '/list', '/other'],
  ])('given a path change %s, when the action arrives, then it passes', async (_given, previousUrl, url) => {
    const { passed, navigate } = await setup(previousUrl)

    const action = await navigate(url)

    expect(passed).toEqual([action])
  })

  it.each([
    ['other query params', '/list?page=1', '/list?page=2'],
    ['added query params', '/list', '/list?page=2'],
    ['removed query params', '/list?page=1', '/list'],
    ['a redirect back to the same path', '/list?page=1', '/legacy?page=2'],
  ])('given only %s, when the action arrives, then it is held back', async (_given, previousUrl, url) => {
    const { passed, navigate } = await setup(previousUrl)
    await navigate(url)

    const pathChange = await navigate('/other')

    expect(passed).toEqual([pathChange])
  })

  it('given no navigation since subscribing, when an action arrives, then it waits for a recognized route', async () => {
    const router = await startOn('/other')
    const earlier = navigatedAction(router, '/other')
    await router.navigateByUrl('/list')
    const { actions, passed, navigate } = apply(router)
    actions.next(earlier)

    const pathChange = await navigate('/other')

    expect(passed).toEqual([pathChange])
  })
})
