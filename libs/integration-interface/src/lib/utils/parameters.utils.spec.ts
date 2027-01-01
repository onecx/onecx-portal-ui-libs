import type { ParametersTopicPayload } from '../topics/parameters/v1/parameters.topic'
import { findParameterValue } from './parameters.utils'

const payload: ParametersTopicPayload = {
  parameters: [
    { productName: 'other-product', appId: 'app', parameters: { color: 'red' } },
    { productName: 'product', appId: 'other-app', parameters: { color: 'green' } },
    { productName: 'product', appId: 'app', parameters: { color: 'blue', enabled: false } },
  ],
}

describe('findParameterValue', () => {
  it('given parameters of several apps, when a name is looked up, then the value of the asked app is returned', () => {
    const result = findParameterValue(payload, 'color', 'product', 'app')

    expect(result).toBe('blue')
  })

  it('given a parameter with the value false, when it is looked up, then false is returned', () => {
    const result = findParameterValue(payload, 'enabled', 'product', 'app')

    expect(result).toBe(false)
  })

  it('given a list without the name, when it is looked up, then undefined is returned', () => {
    const result = findParameterValue(payload, 'size', 'product', 'app')

    expect(result).toBeUndefined()
  })

  it('given no entry for the app, when a name is looked up, then undefined is returned', () => {
    const result = findParameterValue(payload, 'color', 'product', 'unknown-app')

    expect(result).toBeUndefined()
  })
})
