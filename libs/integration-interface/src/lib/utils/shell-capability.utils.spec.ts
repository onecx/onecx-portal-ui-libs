import { ShellCapability } from '../models/shell-capability.model'
import { getShellCapabilities, hasShellCapability, setShellCapabilities } from './shell-capability.utils'

beforeEach(() => {
  vi.stubGlobal('onecx-shell-capabilities', undefined)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('shell capabilities', () => {
  it('given registered capabilities, when they are read, then they are returned', () => {
    setShellCapabilities([ShellCapability.PARAMETERS_TOPIC])

    const result = getShellCapabilities()

    expect(result).toEqual([ShellCapability.PARAMETERS_TOPIC])
  })

  it('given no registered capabilities, when they are read, then undefined is returned', () => {
    const result = getShellCapabilities()

    expect(result).toBeUndefined()
  })

  it('given a registered capability, when it is asked for, then the answer is true', () => {
    setShellCapabilities([ShellCapability.PARAMETERS_TOPIC])

    const result = hasShellCapability(ShellCapability.PARAMETERS_TOPIC)

    expect(result).toBe(true)
  })

  it('given other registered capabilities, when a missing one is asked for, then the answer is false', () => {
    setShellCapabilities([ShellCapability.PARAMETERS_TOPIC])

    const result = hasShellCapability(ShellCapability.DOCUMENT_TITLE_TOPIC)

    expect(result).toBe(false)
  })

  it('given no registered capabilities, when one is asked for, then the answer is false', () => {
    const result = hasShellCapability(ShellCapability.PARAMETERS_TOPIC)

    expect(result).toBe(false)
  })
})
