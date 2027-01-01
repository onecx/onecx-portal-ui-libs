import { createNestedKeyConfiguration, NestedKeyConfiguration } from './create-nested-key-configuration'

describe('createNestedKeyConfiguration', () => {
  it('given a nested key configuration, when it is created, then the same configuration is returned', () => {
    const configuration: (string | NestedKeyConfiguration)[] = ['theme', { list: ['page', { view: ['sort'] }] }]

    const result = createNestedKeyConfiguration(configuration)

    expect(result).toBe(configuration)
  })

  it('given an empty configuration, when it is created, then an empty configuration is returned', () => {
    const result = createNestedKeyConfiguration([])

    expect(result).toEqual([])
  })
})
