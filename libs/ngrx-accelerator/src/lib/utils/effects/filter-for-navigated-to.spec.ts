import { Component, Type } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { NavigationEnd, provideRouter, Router, Routes } from '@angular/router'
import { ROUTER_NAVIGATED, RouterNavigatedAction } from '@ngrx/router-store'
import { Subject } from 'rxjs'
import { filterForNavigatedTo } from './filter-for-navigated-to'

@Component({ template: '' })
class ListComponent {}

@Component({ template: '' })
class DetailComponent {}

@Component({ template: '' })
class HistoryComponent {}

@Component({ template: '' })
class HelpComponent {}

const ROUTES: Routes = [
  {
    path: 'list',
    component: ListComponent,
    children: [
      { path: 'detail', component: DetailComponent, children: [{ path: 'history', component: HistoryComponent }] },
    ],
  },
  { path: 'help', component: HelpComponent, outlet: 'side' },
]

async function setup(component: Type<unknown>) {
  TestBed.configureTestingModule({ providers: [provideRouter(ROUTES)] })
  const router = TestBed.inject(Router)
  const actions = new Subject<RouterNavigatedAction>()
  const passed: RouterNavigatedAction[] = []
  actions.pipe(filterForNavigatedTo(router, component)).subscribe((a) => passed.push(a))

  async function navigate(url: string) {
    await router.navigateByUrl(url)
    const routerState = { root: router.routerState.snapshot.root, url: router.url }
    const event = new NavigationEnd(1, router.url, router.url)
    const action: RouterNavigatedAction = { type: ROUTER_NAVIGATED, payload: { routerState, event } }
    actions.next(action)
    return action
  }
  return { passed, navigate }
}

describe('filterForNavigatedTo', () => {
  it.each([
    ['is the active route', ListComponent, '/list'],
    ['belongs to a child route', DetailComponent, '/list/detail'],
    ['belongs to a grandchild route', HistoryComponent, '/list/detail/history'],
    ['is shown in a secondary outlet', HelpComponent, '/list(side:help)'],
  ])('given the component %s, when the action arrives, then it passes', async (_given, component, url) => {
    const { passed, navigate } = await setup(component)

    const action = await navigate(url)

    expect(passed).toEqual([action])
  })

  it('given a route tree without the component, when the action arrives, then it is held back', async () => {
    const { passed, navigate } = await setup(HistoryComponent)
    await navigate('/list/detail')

    const matching = await navigate('/list/detail/history')

    expect(passed).toEqual([matching])
  })

  it('given the user left the component, when the next action arrives, then it is held back', async () => {
    const { passed, navigate } = await setup(DetailComponent)
    const onDetail = await navigate('/list/detail')

    await navigate('/list')

    expect(passed).toEqual([onDetail])
  })
})
