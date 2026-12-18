import { Subject, of, firstValueFrom } from 'rxjs'
import { Actions } from '@ngrx/effects'
import { createFragmentParamsEffect } from './create-fragment-params-effect'

/** Shared harness: one action per test, plus the navigation the effect is expected to perform. */
function setup(fragment: string | undefined, reducerImpl: (state: any, action: any) => any = (state) => state) {
  const router = { navigate: jest.fn() } as any
  const actionsSubject = new Subject<any>()
  const actions$ = new Actions(actionsSubject.asObservable())
  const actionType = 'TEST'
  const activatedRoute = { fragment: of(fragment) } as any
  const reducer = jest.fn().mockImplementation(reducerImpl)

  const effect$ = createFragmentParamsEffect(actions$, actionType as any, router, activatedRoute, reducer)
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

/** The fragment written by the navigation under test. */
function writtenFragment(harness: ReturnType<typeof setup>): string {
  expect(harness.router.navigate).toHaveBeenCalled()
  const [navigation, extras] = harness.router.navigate.mock.calls[0]
  expect(navigation).toEqual([])
  return (extras as { fragment: string }).fragment
}

describe('createFragmentParamsEffect', () => {
  beforeEach(() => jest.clearAllMocks())

  describe('when the route has no fragment', () => {
    it('does not navigate and does not call the reducer', async () => {
      const harness = setup(undefined)

      await harness.dispatch()

      expect(harness.reducer).not.toHaveBeenCalled()
      expect(harness.router.navigate).not.toHaveBeenCalled()
    })
  })

  describe('when the fragment carries the search criteria', () => {
    it('writes the params returned by the reducer into the fragment', async () => {
      const harness = setup('hash?param=1&test=key', (_state, _action) => ({
        new: 'value',
        test: ['key'],
        another: null,
      }))

      await harness.dispatch()

      expect(harness.reducer).toHaveBeenCalled()
      expect(writtenFragment(harness)).toContain('hash?new=value&test=key')
    })

    it('passes the parsed params to the reducer and appends its result', async () => {
      const harness = setup('search?param=1&test=key', (state) => ({ ...state, page: 2 }))

      await harness.dispatch()

      expect(harness.reducer).toHaveBeenCalledWith({ param: '1', test: 'key' }, { type: 'TEST' })
      expect(writtenFragment(harness)).toBe('search?param=1&test=key&page=2')
    })

    it('omits null and undefined values', async () => {
      const harness = setup('search?param=1', () => ({ name: 'x', a: null, b: undefined }))

      await harness.dispatch()

      expect(writtenFragment(harness)).toBe('search?name=x')
    })

    it('treats a fragment without "?" as a prefix with no params', async () => {
      const harness = setup('search', (state) => ({ ...state, page: 1 }))

      await harness.dispatch()

      expect(harness.reducer).toHaveBeenCalledWith({}, { type: 'TEST' })
      expect(writtenFragment(harness)).toBe('search?page=1')
    })

    it('supports an empty prefix', async () => {
      const harness = setup('?a=1', (state) => ({ ...state, b: '2' }))

      await harness.dispatch()

      expect(harness.reducer).toHaveBeenCalledWith({ a: '1' }, { type: 'TEST' })
      expect(writtenFragment(harness)).toBe('?a=1&b=2')
    })

    it('splits the fragment at the first "?" only', async () => {
      const harness = setup('search?q=a?b')

      await harness.dispatch()

      expect(harness.reducer).toHaveBeenCalledWith({ q: 'a?b' }, { type: 'TEST' })
      expect(writtenFragment(harness)).toBe('search?q=a%3Fb')
    })
  })

  describe('when a param holds several values', () => {
    it('collects repeated keys of the fragment into an array', async () => {
      const harness = setup('list?ids=1&ids=2&x=1')

      await harness.dispatch()

      expect(harness.reducer).toHaveBeenCalledWith({ ids: ['1', '2'], x: '1' }, { type: 'TEST' })
      expect(writtenFragment(harness)).toBe('list?ids=1&ids=2&x=1')
    })

    it('writes an array value as repeated keys', async () => {
      const harness = setup('list?x=1', () => ({ ids: [1, 2] }))

      await harness.dispatch()

      expect(writtenFragment(harness)).toBe('list?ids=1&ids=2')
    })

    it('omits null and undefined elements of an array value', async () => {
      const harness = setup('search?x=1', () => ({ ids: ['a', null, undefined, 'b'] }))

      await harness.dispatch()

      expect(writtenFragment(harness)).toBe('search?ids=a&ids=b')
    })

    it('writes no key when an array value holds nothing but null and undefined', async () => {
      const harness = setup('search?x=1', () => ({ name: 'x', ids: [null, undefined] }))

      await harness.dispatch()

      expect(writtenFragment(harness)).toBe('search?name=x')
    })

    it('keeps repeated-key values when the reducer spreads the state', async () => {
      const harness = setup('search?status=A&status=B', (state) => ({ ...state, page: 1 }))

      await harness.dispatch()

      expect(harness.reducer).toHaveBeenCalledWith({ status: ['A', 'B'] }, { type: 'TEST' })
      expect(writtenFragment(harness)).toBe('search?status=A&status=B&page=1')
    })
  })

  describe('the navigation options', () => {
    it('replaces the URL and reloads on the same URL', async () => {
      const harness = setup('search?param=1', () => ({ page: 2 }))

      await harness.dispatch()

      const [, options] = harness.router.navigate.mock.calls[0]
      expect(options).toEqual(
        expect.objectContaining({
          replaceUrl: true,
          onSameUrlNavigation: 'reload',
          relativeTo: harness.activatedRoute,
        })
      )
    })
  })
})
