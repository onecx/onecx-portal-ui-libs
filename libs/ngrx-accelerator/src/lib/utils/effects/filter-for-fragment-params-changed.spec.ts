import { TestBed } from '@angular/core/testing'
import { NavigationEnd, provideRouter, Router } from '@angular/router'
import { ROUTER_NAVIGATED, RouterNavigatedAction } from '@ngrx/router-store'
import { Subject } from 'rxjs'
import { z, ZodType } from 'zod'
import { filterOutFragmentParamsHaveNotChanged } from './filter-for-fragment-params-changed'

const values = z.union([z.string(), z.array(z.string())])
const criteria = z.object({ name: values.optional(), q: values.optional() })
const textOnly = z.object({ name: z.string().optional() })

function navigatedAction(router: Router, url: string): RouterNavigatedAction {
  const routerState = { root: router.routerState.snapshot.root, url: router.url }
  const event = new NavigationEnd(1, url, router.url)
  return { type: ROUTER_NAVIGATED, payload: { routerState, event } }
}

const emptyNotAllowed = (schema: ZodType) => (router: Router) => filterOutFragmentParamsHaveNotChanged(router, schema)
const emptyAllowed = (router: Router) => filterOutFragmentParamsHaveNotChanged(router, criteria, true)

async function setup(previousUrl: string, operator: ReturnType<typeof emptyNotAllowed>) {
  TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', children: [] }])] })
  const router = TestBed.inject(Router)
  await router.navigateByUrl(previousUrl)
  const actions = new Subject<RouterNavigatedAction>()
  const passed: RouterNavigatedAction[] = []
  actions.pipe(operator(router)).subscribe((action) => passed.push(action))

  async function navigate(url: string) {
    await router.navigateByUrl(url)
    const action = navigatedAction(router, url)
    actions.next(action)
    return action
  }
  return { passed, navigate }
}

describe('filterOutFragmentParamsHaveNotChanged', () => {
  it.each([
    ['another value', '/page#s?name=1', '/page#s?name=2'],
    ['a first param', '/page', '/page#s?name=2'],
    ['a further value of a repeated key', '/page#s?name=2', '/page#s?name=1&name=2'],
    ['another value after a second "?"', '/page#s?q=a?b', '/page#s?q=a?c'],
  ])('given %s, when the action arrives, then it passes', async (_given, previousUrl, url) => {
    const { passed, navigate } = await setup(previousUrl, emptyNotAllowed(criteria))

    const action = await navigate(url)

    expect(passed).toStrictEqual([action])
  })

  it.each([
    ['equal fragment params', '/page#s?name=1', '/other#s?name=1'],
    ['a change only of params the schema ignores', '/page#s?x=1', '/page#s?x=2'],
    ['no fragment params', '/page#s?name=1', '/page'],
  ])('given %s, when the action arrives, then it is held back', async (_given, previousUrl, url) => {
    const { passed, navigate } = await setup(previousUrl, emptyNotAllowed(criteria))
    await navigate(url)

    const change = await navigate('/last#s?name=9')

    expect(passed).toStrictEqual([change])
  })

  it.each([
    ['a repeated key', '/page#s?name=1', '/page#s?name=1&name=2'],
    ['a previous repeated key', '/page#s?name=1&name=2', '/page#s?name=3'],
  ])('given %s for a text-only schema, when the action arrives, then it is held back', async (_given, from, url) => {
    const { passed, navigate } = await setup(from, emptyNotAllowed(textOnly))

    await navigate(url)

    expect(passed).toEqual([])
  })

  it('given params that fail the schema, when the action arrives, then it is held back', async () => {
    const schema = z.object({ name: z.literal('1') })
    const { passed, navigate } = await setup('/page#s?name=1', emptyNotAllowed(schema))

    await navigate('/page#s?name=2')

    expect(passed).toEqual([])
  })
})

describe('filterOutFragmentParamsHaveNotChanged with an empty params list allowed', () => {
  it.each([
    ['no params before and after', '/page', '/other'],
    ['only ignored params before and after', '/page#s?x=1', '/page#s?x=2'],
    ['all params removed', '/page#s?name=1', '/page'],
  ])('given %s, when the action arrives, then it passes', async (_given, previousUrl, url) => {
    const { passed, navigate } = await setup(previousUrl, emptyAllowed)

    const action = await navigate(url)

    expect(passed).toStrictEqual([action])
  })

  it('given equal params, when the action arrives, then it is held back', async () => {
    const { passed, navigate } = await setup('/page#s?name=1', emptyAllowed)
    await navigate('/other#s?name=1')

    const change = await navigate('/other#s?name=2')

    expect(passed).toStrictEqual([change])
  })
})
