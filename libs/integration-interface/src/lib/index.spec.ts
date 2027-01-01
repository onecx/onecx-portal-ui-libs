const topics = [
  'CurrentMfeTopic',
  'CurrentPageTopic',
  'GlobalErrorTopic',
  'GlobalLoadingTopic',
  'CurrentThemeTopic',
  'UserProfileTopic',
  'ConfigurationTopic',
  'CurrentWorkspaceTopic',
  'IsAuthenticatedTopic',
  'MessageTopic',
  'RemoteComponentsTopic',
  'PermissionsTopic',
  'PermissionsRpcTopic',
  'EventsTopic',
  'ResizedEventsTopic',
  'CurrentLocationTopic',
  'ParametersTopic',
  'ImageRepositoryTopic',
  'IconTopic',
  'DynamicTranslationsTopic',
  'DocumentTitleTopic',
  'NotificationTopic',
]
const gatherers = ['AiContextGatherer', 'AiCompletionGatherer', 'AiAgentGatherer']
const services = [
  'ImageRepositoryService',
  'IconService',
  'DynamicTranslationService',
  'NotificationService',
  'OneCXAiCompletionService',
  'OneCXAiAgentService',
]
const functions = [
  'ensureIconCache',
  'generateClassName',
  'normalizeIconName',
  'getDynamicTranslationsCache',
  'getShellCapabilities',
  'hasShellCapability',
  'setShellCapabilities',
  'constructBaseUrlFromWorkspace',
  'constructEndpointUrl',
  'constructRouteUrl',
  'doesUrlExistForWorkspace',
  'dissolveEndpoint',
  'fillParamsForPath',
  'filterRouteFromList',
  'getStringFromUnknown',
  'determineBrowserLanguage',
  'resolveLegacyLanguage',
  'resolveProfileLanguage',
  'findParameterValue',
  'getInlinedConfig',
  'resolveConfig',
  'resolveConfigPayload',
  'buildPortalMessagePayload',
  'buildTranslatedMessage',
  'resolveTranslation',
  'consumerAiCompletionProvider',
  'consumerAiAgentProvider',
]
const enums = [
  'OverrideType',
  'PhoneType',
  'Technologies',
  'EventType',
  'ResizedEventType',
  'DynamicTranslationsMessageType',
  'ShellCapability',
]

function kindOf(value: unknown): string {
  return typeof value === 'function' && String(value).startsWith('class ') ? 'class' : typeof value
}

async function importExportedKinds(): Promise<Record<string, string>> {
  const entryPoint = await import('../index')
  return Object.fromEntries(Object.entries(entryPoint).map(([name, value]) => [name, kindOf(value)]))
}

function allOf(names: string[], kind: string): Record<string, string> {
  return Object.fromEntries(names.map((name) => [name, kind]))
}

describe('integration-interface package entry point', () => {
  it.each([
    { group: 'topics', names: topics, kind: 'class' },
    { group: 'gatherers', names: gatherers, kind: 'class' },
    { group: 'services', names: services, kind: 'class' },
    { group: 'utilities', names: functions, kind: 'function' },
    { group: 'enums', names: enums, kind: 'object' },
    { group: 'constants', names: ['UNVERSIONED_KEY'], kind: 'string' },
  ])('given the package entry point, when it is imported, then it exports the $group', async ({ names, kind }) => {
    const exportedKinds = await importExportedKinds()

    expect(exportedKinds).toEqual(expect.objectContaining(allOf(names, kind)))
  })
})
