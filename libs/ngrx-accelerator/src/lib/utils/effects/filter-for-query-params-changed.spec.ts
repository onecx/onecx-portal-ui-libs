import { TestBed } from '@angular/core/testing'
import { NavigationEnd, provideRouter, Router } from '@angular/router'
import { ROUTER_NAVIGATED, RouterNavigatedAction } from '@ngrx/router-store'
import { Subject } from 'rxjs'
import { z, ZodType } from 'zod'
import { filterOutQueryParamsHaveNotChanged } from './filter-for-query-params-changed'

const page = z.enum(['1', '2', '3'])
const SCHEMA = z.object({ page: page.optional() })

function navigatedAction(router: Router): RouterNavigatedAction {
  const { url } = router
  const routerState = { root: router.routerState.snapshot.root, url }
  return { type: ROUTER_NAVIGATED, payload: { routerState, event: new NavigationEnd(1, url, url) } }
}

interface Options {
  schema?: ZodType
  allowEmpty?: boolean
}

async function startOn(url: string) {
  const routes = [
    { path: 'list', children: [] },
    { path: 'other', children: [] },
  ]
  TestBed.configureTestingModule({ providers: [provideRouter(routes)] })
  const router = TestBed.inject(Router)
  await router.navigateByUrl(url)
  return router
}

/** Applies the operator; `passed` collects the actions that get through. */
function apply(router: Router, { schema = SCHEMA, allowEmpty }: Options = {}) {
  const actions = new Subject<RouterNavigatedAction>()
  const passed: RouterNavigatedAction[] = []
  actions.pipe(filterOutQueryParamsHaveNotChanged(router, schema, allowEmpty)).subscribe((a) => passed.push(a))

  async function navigate(url: string) {
    await router.navigateByUrl(url)
    return navigatedAction(router)
  }
  /** Sends an action that has to pass, as proof that the operator was still running. */
  async function sendChangedPage() {
    await navigate('/list?page=2')
    const changed = await navigate('/list?page=3')
    actions.next(changed)
    return changed
  }
  return { actions, passed, navigate, sendChangedPage }
}

async function setup(previousUrl: string, options?: Options) {
  return apply(await startOn(previousUrl), options)
}

describe('filterOutQueryParamsHaveNotChanged', () => {
  it.each([
    { given: 'different query params', previousUrl: '/list?page=1', url: '/list?page=2' },
    { given: 'no query params before and an empty list allowed', previousUrl: '/list', url: '/list?page=1' },
    { given: 'no query params after and an empty list allowed', previousUrl: '/list?page=1', url: '/list' },
    { given: 'no query params at all and an empty list allowed', previousUrl: '/list', url: '/other' },
  ])('given $given, when the action arrives, then it passes', async ({ previousUrl, url }) => {
    const { actions, passed, navigate } = await setup(previousUrl, { allowEmpty: true })
    const action = await navigate(url)

    actions.next(action)

    expect(passed).toEqual([action])
  })

  it('given different query params and the default options, when the action arrives, then it passes', async () => {
    const { actions, passed, navigate } = await setup('/list?page=1')
    const action = await navigate('/list?page=2')

    actions.next(action)

    expect(passed).toEqual([action])
  })

  it.each([
    ['equal query params', '/list?page=1', '/list?page=1&other=x'],
    ['only query params unknown to the schema changed', '/list?other=1', '/list?other=2'],
    ['new query params that fail the schema', '/list?page=1', '/list?page=x'],
    ['previous query params that fail the schema', '/list?page=x', '/list?page=1'],
    ['no query params and the default of not allowing that', '/list?page=1', '/list'],
    ['no query params at all and the default of not allowing that', '/list', '/other'],
  ])('given %s, when the action arrives, then it is held back', async (_given, previousUrl, url) => {
    const { actions, passed, navigate, sendChangedPage } = await setup(previousUrl)
    actions.next(await navigate(url))

    const changed = await sendChangedPage()

    expect(passed).toEqual([changed])
  })

  it('given a schema that requires a param and an empty list is allowed, when both are empty, then it is held back', async () => {
    const { actions, passed, navigate, sendChangedPage } = await setup('/list', {
      schema: z.object({ page }),
      allowEmpty: true,
    })
    actions.next(await navigate('/other'))

    const changed = await sendChangedPage()

    expect(passed).toEqual([changed])
  })

  it.each([
    ['added to', '/list', '/list?page=1'],
    ['removed from', '/list?page=1', '/list'],
  ])(
    'given a schema with a default page, when the default page is %s the URL, then it is held back',
    async (_given, previousUrl, url) => {
      const schema = z.object({ page: page.default('1') })
      const { actions, passed, navigate, sendChangedPage } = await setup(previousUrl, { schema, allowEmpty: true })
      actions.next(await navigate(url))

      const changed = await sendChangedPage()

      expect(passed).toEqual([changed])
    }
  )

  it('given only a navigation to an unknown route, when an action arrives, then it waits for a recognized one', async () => {
    const router = await startOn('/list?page=2')
    const earlier = navigatedAction(router)
    await router.navigateByUrl('/list?page=1')
    const { actions, passed, sendChangedPage } = apply(router)
    await expect(router.navigateByUrl('/unknown')).rejects.toThrow()
    actions.next(earlier)

    const changed = await sendChangedPage()

    expect(passed).toEqual([changed])
  })

  // Outside the typed contract: a custom router-store serializer of an application can leave out `root`.
  it('given a router state without a root, when the action arrives, then it is held back', async () => {
    const { actions, passed, navigate, sendChangedPage } = await setup('/list?page=1')
    const action = await navigate('/list?page=2')
    actions.next(
      Object.assign(action, { payload: { ...action.payload, routerState: { url: action.payload.routerState.url } } })
    )

    const changed = await sendChangedPage()

    expect(passed).toEqual([changed])
  })
})
