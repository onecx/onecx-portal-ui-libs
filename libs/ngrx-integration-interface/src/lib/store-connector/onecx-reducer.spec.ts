import { Action } from '@ngrx/store'
import { OneCxActions } from './onecx-actions'
import { oneCxReducer } from './onecx-reducer'
import { OneCxState } from './onecx-state'

const workspace = { baseUrl: '/', workspaceName: 'ws', portalName: 'ws', microfrontendRegistrations: [] }
const mfe = {
  mountPath: '/app',
  remoteBaseUrl: 'http://localhost:4201',
  baseHref: '/app/',
  shellName: 'shell',
  appId: 'app',
  productName: 'product',
}
const userProfile = { userId: 'user', person: {} }

const earlier: OneCxState = { permissions: ['EARLIER'], config: { earlier: 'value' } }

const actions: { name: string; action: Action; change: OneCxState }[] = [
  {
    name: 'navigated',
    action: OneCxActions.navigated({ event: { url: '/page', isFirst: false } }),
    change: { location: { url: '/page', isFirst: false } },
  },
  {
    name: 'permissionsChanged',
    action: OneCxActions.permissionsChanged({ permissions: ['READ'] }),
    change: { permissions: ['READ'] },
  },
  { name: 'configChanged', action: OneCxActions.configChanged({ config: { a: '1' } }), change: { config: { a: '1' } } },
  {
    name: 'currentMfeChanged',
    action: OneCxActions.currentMfeChanged({ currentMfe: mfe }),
    change: { currentMfe: mfe },
  },
  {
    name: 'currentPageChanged',
    action: OneCxActions.currentPageChanged({ currentPage: { path: '/page' } }),
    change: { currentPage: { path: '/page' } },
  },
  {
    name: 'currentThemeChanged',
    action: OneCxActions.currentThemeChanged({ currentTheme: { name: 'dark' } }),
    change: { currentTheme: { name: 'dark' } },
  },
  {
    name: 'currentWorkspaceChanged',
    action: OneCxActions.currentWorkspaceChanged({ currentWorkspace: workspace }),
    change: { currentWorkspace: workspace },
  },
  {
    name: 'appConfigChanged',
    action: OneCxActions.appConfigChanged({ appConfig: { b: '2' } }),
    change: { appConfig: { b: '2' } },
  },
  {
    name: 'userProfileChanged',
    action: OneCxActions.userProfileChanged({ userProfile }),
    change: { userProfile },
  },
]

describe('oneCxReducer', () => {
  it('given no state, when an unrelated action is reduced, then the state is empty', () => {
    const state = oneCxReducer(undefined, { type: 'unrelated' })

    expect(state).toEqual({})
  })

  it('given a state, when an unrelated action is reduced, then the same state is returned', () => {
    const state = oneCxReducer(earlier, { type: 'unrelated' })

    expect(state).toBe(earlier)
  })

  it.each(actions)(
    'given a state with other slices, when $name is reduced, then its slice is set and the others are kept',
    ({ action, change }) => {
      const state = oneCxReducer(earlier, action)

      expect(state).toEqual({ ...earlier, ...change })
    }
  )

  it('given a current page, when currentPageChanged without a page is reduced, then the current page is removed', () => {
    const previous: OneCxState = { currentPage: { path: '/page' } }

    const state = oneCxReducer(previous, OneCxActions.currentPageChanged({ currentPage: undefined }))

    expect(state.currentPage).toBeUndefined()
  })
})
