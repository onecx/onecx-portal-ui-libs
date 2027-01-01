import { ShellCapability, getShellCapabilities } from '@onecx/integration-interface'
import { Capability, ShellCapabilityService } from './shell-capability.service'

describe('ShellCapabilityService', () => {
  beforeEach(() => {
    vi.stubGlobal('onecx-shell-capabilities', undefined)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('given no capabilities, when the shell sets them, then other applications can read them', () => {
    ShellCapabilityService.setCapabilities([ShellCapability.PARAMETERS_TOPIC])

    expect(getShellCapabilities()).toEqual([ShellCapability.PARAMETERS_TOPIC])
  })

  it('given capabilities including current location, when current location is asked for, then it is present', () => {
    ShellCapabilityService.setCapabilities([ShellCapability.PARAMETERS_TOPIC, ShellCapability.CURRENT_LOCATION_TOPIC])

    const result = new ShellCapabilityService().hasCapability(ShellCapability.CURRENT_LOCATION_TOPIC)

    expect(result).toBe(true)
  })

  it('given capabilities without current location, when current location is asked for, then it is missing', () => {
    ShellCapabilityService.setCapabilities([ShellCapability.PARAMETERS_TOPIC])

    const result = new ShellCapabilityService().hasCapability(ShellCapability.CURRENT_LOCATION_TOPIC)

    expect(result).toBe(false)
  })

  it('given a shell that sets no capabilities, when a capability is asked for, then it is missing', () => {
    const result = new ShellCapabilityService().hasCapability(ShellCapability.PARAMETERS_TOPIC)

    expect(result).toBe(false)
  })

  it('given the Capability export, when a consumer reads it, then it is the shell capability enum', () => {
    const exported = Capability

    expect(exported).toBe(ShellCapability)
  })
})
