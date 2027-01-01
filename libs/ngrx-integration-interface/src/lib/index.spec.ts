import * as entryPoint from '../index'

const connectorServices = [
  'AppConfigStoreConnectorService',
  'ConfigurationStoreConnectorService',
  'CurrentMfeStoreConnectorService',
  'CurrentPageStoreConnectorService',
  'CurrentThemeStoreConnectorService',
  'CurrentWorkspaceStoreConnectorService',
  'NavigatedEventStoreConnectorService',
  'PermissionsStoreConnectorService',
]
const connectorProviders = [
  'provideAppConfigStoreConnector',
  'provideConfigurationStoreConnector',
  'provideCurrentMfeStoreConnector',
  'provideCurrentPageStoreConnector',
  'provideCurrentThemeStoreConnector',
  'provideCurrentWorkspaceStoreConnector',
  'provideNavigatedEventStoreConnector',
  'providePermissionsStoreConnector',
]

function kindOf(value: unknown): string {
  if (typeof value !== 'function') {
    return typeof value
  }
  return String(value).startsWith('class ') ? 'class' : 'function'
}

function allOf(names: string[], kind: string): Record<string, string> {
  return Object.fromEntries(names.map((name) => [name, kind]))
}

const exportedKinds = Object.fromEntries(Object.entries(entryPoint).map(([name, value]) => [name, kindOf(value)]))

describe('ngrx-integration-interface package entry point', () => {
  it.each([
    { group: 'actions', names: ['OneCxActions'], kind: 'object' },
    {
      group: 'reducer and selectors',
      names: ['oneCxReducer', 'getOneCxSelectors', 'createOneCxSelector'],
      kind: 'function',
    },
    { group: 'store connector providers', names: connectorProviders, kind: 'function' },
    { group: 'store connector services', names: connectorServices, kind: 'class' },
  ])('given the package entry point, when it is imported, then it exports the $group', ({ names, kind }) => {
    const expected = allOf(names, kind)

    expect(exportedKinds).toEqual(expect.objectContaining(expected))
  })
})
