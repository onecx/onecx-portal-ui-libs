const services = [
  'AppConfigService',
  'AppStateService',
  'ConfigurationService',
  'DynamicTranslationService',
  'IconService',
  'ImageRepositoryService',
  'NotificationService',
  'ParametersService',
  'PortalMessageService',
  'RemoteComponentsService',
  'ShellCapabilityService',
  'ThemeService',
  'UserService',
  'WorkspaceService',
]
const enums = ['CONFIG_KEY', 'POLYFILL_SCOPE_MODE', 'Capability']
const injectionTokens = ['APP_CONFIG', 'APPLICATION_NAME', 'DYNAMIC_CONTAINER', 'SANITY_CHECK']
const mockProviders = [
  'provideAppConfigServiceMock',
  'provideAppStateServiceMock',
  'provideConfigurationServiceMock',
  'providePortalMessageServiceMock',
  'provideRemoteComponentsServiceMock',
  'provideShellCapabilityServiceMock',
  'provideUserServiceMock',
]

function kindOf(value: unknown): string {
  if (typeof value === 'function') {
    return String(value).startsWith('class ') ? 'class' : 'function'
  }
  return String(value).startsWith('InjectionToken ') ? 'injection token' : typeof value
}

function kindsOf(entryPoint: object): Record<string, string> {
  return Object.fromEntries(Object.entries(entryPoint).map(([name, value]) => [name, kindOf(value)]))
}

function allOf(names: string[], kind: string): Record<string, string> {
  return Object.fromEntries(names.map((name) => [name, kind]))
}

// loading the entry points compiles the whole library, which can exceed the default timeout
const importTimeout = 60_000

describe('angular-integration-interface package entry point', () => {
  let exportedKinds: Record<string, string>

  beforeAll(async () => {
    exportedKinds = kindsOf(await import('../index'))
  }, importTimeout)

  it.each([
    { group: 'services', names: services, kind: 'class' },
    { group: 'enums', names: enums, kind: 'object' },
    { group: 'injection tokens', names: injectionTokens, kind: 'injection token' },
  ])('given the package entry point, when it is imported, then it exports the $group', ({ names, kind }) => {
    const expected = allOf(names, kind)

    expect(exportedKinds).toEqual(expect.objectContaining(expected))
  })
})

describe('angular-integration-interface mocks entry point', () => {
  let exportedKinds: Record<string, string>

  beforeAll(async () => {
    exportedKinds = kindsOf(await import('../../mocks'))
  }, importTimeout)

  it('given the mocks entry point, when it is imported, then it exports the mock providers', () => {
    const expected = allOf(mockProviders, 'function')

    expect(exportedKinds).toEqual(expect.objectContaining(expected))
  })
})
