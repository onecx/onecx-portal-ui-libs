import * as accelerator from '../index'

describe('public API of @onecx/accelerator', () => {
  it.each([
    'Topic',
    'TopicPublisher',
    'SyncableTopic',
    'FakeTopic',
    'BroadcastChannelMock',
    'Gatherer',
    'createLoggerFactory',
    'ensureProperty',
    'getLocation',
    'getNormalizedBrowserLocales',
    'getUTCDateWithoutTimezoneIssues',
    'isTest',
    'isValidDate',
    'normalizeLocales',
  ])('given the package entry point, when it is imported, then %s is exported', (name) => {
    expect(accelerator).toHaveProperty(name, expect.any(Function))
  })
})
