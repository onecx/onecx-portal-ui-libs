import { createOneCxSelector, getOneCxSelectors } from './onecx-selectors'
import { OneCxState } from './onecx-state'

const onecx: OneCxState = {
  location: { url: '/page', isFirst: false },
  permissions: ['READ'],
  config: { a: '1' },
  currentMfe: {
    mountPath: '/app',
    remoteBaseUrl: 'http://localhost:4201',
    baseHref: '/app/',
    shellName: 'shell',
    appId: 'app',
    productName: 'product',
  },
  currentPage: { path: '/page' },
  currentTheme: { name: 'dark' },
  currentWorkspace: { baseUrl: '/', workspaceName: 'ws', portalName: 'ws', microfrontendRegistrations: [] },
  appConfig: { b: '2' },
  userProfile: { userId: 'user', person: {} },
}

describe('getOneCxSelectors', () => {
  it.each([
    { selector: 'selectLocation', slice: 'location' },
    { selector: 'selectPermissions', slice: 'permissions' },
    { selector: 'selectConfig', slice: 'config' },
    { selector: 'selectCurrentMfe', slice: 'currentMfe' },
    { selector: 'selectCurrentPage', slice: 'currentPage' },
    { selector: 'selectCurrentTheme', slice: 'currentTheme' },
    { selector: 'selectCurrentWorkspace', slice: 'currentWorkspace' },
    { selector: 'selectAppConfig', slice: 'appConfig' },
    { selector: 'selectUserProfile', slice: 'userProfile' },
  ] as const)(
    'given the onecx feature state, when $selector is applied, then the $slice slice is returned',
    ({ selector, slice }) => {
      const selectors = getOneCxSelectors()

      const selected = selectors[selector]({ onecx })

      expect(selected).toBe(onecx[slice])
    }
  )

  it.each([
    { given: 'no location', location: undefined, expected: false },
    { given: 'the first location', location: { url: '/', isFirst: true }, expected: false },
    { given: 'a later location', location: { url: '/next', isFirst: false }, expected: true },
  ])(
    'given $given, when selectBackNavigationPossible is applied, then it returns $expected',
    ({ location, expected }) => {
      const { selectBackNavigationPossible } = getOneCxSelectors()

      const possible = selectBackNavigationPossible({ onecx: { location } })

      expect(possible).toBe(expected)
    }
  )

  it('given a custom state selector, when a selector is applied, then it reads the selected state', () => {
    const { selectPermissions } = getOneCxSelectors((state: { shell: OneCxState }) => state.shell)

    const permissions = selectPermissions({ shell: { permissions: ['WRITE'] } })

    expect(permissions).toEqual(['WRITE'])
  })
})

describe('createOneCxSelector', () => {
  it('given a state with the onecx feature, when the selector is applied, then the feature state is returned', () => {
    const selectOneCx = createOneCxSelector()

    const selected = selectOneCx({ onecx })

    expect(selected).toBe(onecx)
  })
})
