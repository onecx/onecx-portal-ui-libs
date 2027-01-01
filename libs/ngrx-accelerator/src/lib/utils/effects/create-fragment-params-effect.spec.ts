import { TestBed } from '@angular/core/testing'
import { ActivatedRoute, provideRouter, Router } from '@angular/router'
import { Actions, getEffectsMetadata } from '@ngrx/effects'
import { Action, createAction } from '@ngrx/store'
import { Subject } from 'rxjs'
import { createFragmentParamsEffect } from './create-fragment-params-effect'

type Params = Record<string, unknown>

const save = createAction('[Search] save')
const reset = createAction('[Search] reset')
const keep = (params: Params) => params

async function setup(fragment: string | null, write: (params: Params) => Params = keep) {
  TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', children: [] }])] })
  const router = TestBed.inject(Router)
  await router.navigateByUrl(fragment === null ? '/page' : `/page#${fragment}`)
  const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true)
  const route = TestBed.inject(ActivatedRoute)
  const reducer = vi.fn(write)
  const actions = new Subject<Action>()
  const save$ = createFragmentParamsEffect(new Actions(actions), save, router, route, reducer)
  save$.subscribe()
  return { navigate, reducer, route, save$, dispatch: (action: Action = save()) => actions.next(action) }
}

function navigationTo(fragment: string) {
  return [[[], expect.objectContaining({ fragment })]]
}

describe('createFragmentParamsEffect', () => {
  it('given the effect, when it is registered, then it dispatches no actions', async () => {
    const { save$ } = await setup('search')

    const metadata = getEffectsMetadata({ save$ })

    expect(metadata).toMatchObject({ save$: { dispatch: false } })
  })

  it('given an action of the type, when it arrives, then the route is replaced and reloaded', async () => {
    const { navigate, route, dispatch } = await setup('search?param=1', () => ({ page: 2 }))

    dispatch()

    const options = { relativeTo: route, fragment: 'search?page=2', replaceUrl: true, onSameUrlNavigation: 'reload' }
    expect(navigate.mock.calls).toStrictEqual([[[], options]])
  })

  it('given an action of another type, when it arrives, then only the action of the type navigates', async () => {
    const { navigate, dispatch } = await setup('search?param=1')

    dispatch(reset())
    dispatch()

    expect(navigate).toHaveBeenCalledTimes(1)
  })

  it('given no fragment, when the action arrives, then the reducer is not asked and nothing is navigated', async () => {
    const { navigate, reducer, dispatch } = await setup(null)

    dispatch()

    expect([reducer.mock.calls, navigate.mock.calls]).toEqual([[], []])
  })
})

describe('createFragmentParamsEffect reducer input', () => {
  it.each([
    ['search?param=1&test=key', { param: '1', test: 'key' }],
    ['search', {}],
    ['?a=1', { a: '1' }],
    ['search?q=a?b', { q: 'a?b' }],
    ['list?ids=1&ids=2&x=1', { ids: ['1', '2'], x: '1' }],
  ])('given the fragment "%s", when the action arrives, then the reducer gets its params', async (fragment, params) => {
    const { reducer, dispatch } = await setup(fragment)

    dispatch()

    expect(reducer.mock.calls).toEqual([[params, save()]])
  })
})

describe('createFragmentParamsEffect written fragment', () => {
  it.each([
    ['search?param=1&test=key', { page: 2 }, 'search?param=1&test=key&page=2'],
    ['search', { page: 1 }, 'search?page=1'],
    ['?a=1', { b: '2' }, '?a=1&b=2'],
    ['search?q=a?b', {}, 'search?q=a%3Fb'],
    ['list?ids=1&ids=2&x=1', {}, 'list?ids=1&ids=2&x=1'],
    ['search?status=A&status=B', { page: 1 }, 'search?status=A&status=B&page=1'],
  ])('given "%s", when the reducer adds %j to the params, then "%s" is written', async (fragment, added, written) => {
    const { navigate, dispatch } = await setup(fragment, (params) => ({ ...params, ...added }))

    dispatch()

    expect(navigate.mock.calls).toEqual(navigationTo(written))
  })

  it.each([
    ['null and undefined values', { name: 'x', a: null, b: undefined }, 'search?name=x'],
    ['a new set of keys', { new: 'value', test: ['key'], another: null }, 'search?new=value&test=key'],
    ['an array value', { ids: [1, 2] }, 'search?ids=1&ids=2'],
    ['null elements in an array', { ids: ['a', null, undefined, 'b'] }, 'search?ids=a&ids=b'],
    ['an array of only null elements', { name: 'x', ids: [null, undefined] }, 'search?name=x'],
  ])(
    'given a reducer returning %s, when the action arrives, then it is written so',
    async (_given, params, written) => {
      const { navigate, dispatch } = await setup('search?x=1', () => params)

      dispatch()

      expect(navigate.mock.calls).toEqual(navigationTo(written))
    }
  )
})
