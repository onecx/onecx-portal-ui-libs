import { TestBed } from '@angular/core/testing'
import { NavigationEnd, provideRouter, Router } from '@angular/router'
import { ROUTER_NAVIGATED, RouterNavigatedAction } from '@ngrx/router-store'
import { Subject } from 'rxjs'
import { filterOutOnlyFragmentParamsChanged } from './filter-for-only-fragment-params-changed'

async function setup(previousUrl: string) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([
        { path: 'legacy', redirectTo: 'list' },
        { path: '**', children: [] },
      ]),
    ],
  })
  const router = TestBed.inject(Router)
  await router.navigateByUrl(previousUrl)
  const actions = new Subject<RouterNavigatedAction>()
  const passed: RouterNavigatedAction[] = []
  actions.pipe(filterOutOnlyFragmentParamsChanged(router)).subscribe((action) => passed.push(action))

  async function navigate(url: string) {
    await router.navigateByUrl(url)
    const routerState = { root: router.routerState.snapshot.root, url: router.url }
    const event = new NavigationEnd(1, url, router.url)
    const action: RouterNavigatedAction = { type: ROUTER_NAVIGATED, payload: { routerState, event } }
    actions.next(action)
    return action
  }
  return { passed, navigate }
}

describe('filterOutOnlyFragmentParamsChanged', () => {
  it.each([
    ['with the same fragment', '/list#s?name=1', '/other#s?name=1'],
    ['with another fragment', '/list#s?name=1', '/other#s?name=2'],
    ['without a fragment', '/list', '/other'],
    ['in the query params', '/list?page=1#s', '/list?page=2#s'],
  ])('given a URL change %s, when the action arrives, then it passes', async (_given, previousUrl, url) => {
    const { passed, navigate } = await setup(previousUrl)

    const action = await navigate(url)

    expect(passed).toStrictEqual([action])
  })

  it.each([
    ['another fragment', '/list#s?name=1', '/list#s?name=2'],
    ['an added fragment', '/list', '/list#s?name=2'],
    ['a removed fragment', '/list#s?name=1', '/list'],
    ['a redirect back to the same path', '/list#s?name=1', '/legacy#s?name=2'],
  ])('given only %s, when the action arrives, then it is held back', async (_given, previousUrl, url) => {
    const { passed, navigate } = await setup(previousUrl)
    await navigate(url)

    const pathChange = await navigate('/other')

    expect(passed).toStrictEqual([pathChange])
  })
})
