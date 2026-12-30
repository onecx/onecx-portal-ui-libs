import { createNestedKeyConfiguration } from './create-nested-key-configuration'

describe('createNestedKeyConfiguration', () => {
  it('given a nested key configuration, when it is created, then the configuration is returned as is', () => {
    const configuration = [{ key: ['nested', 'value'] }]

    const result = createNestedKeyConfiguration(configuration)

    expect(result).toBe(configuration)
  })

  it('given an empty configuration, when it is created, then an empty configuration is returned', () => {
    const result = createNestedKeyConfiguration([])

    expect(result).toEqual([])
  })
})
