import { TestBed } from '@angular/core/testing'
import { FakeTopic } from '@onecx/accelerator'
import {
  provideAppStateServiceMock,
  provideShellCapabilityServiceMock,
  ShellCapabilityServiceMock,
} from '@onecx/angular-integration-interface/mocks'
import { ParametersTopicPayload } from '@onecx/integration-interface'
import { ParametersService } from './parameters.service'
import { Capability } from './shell-capability.service'

// The app state mock runs the current MFE as product "test" with app "test".
const parameters: ParametersTopicPayload['parameters'] = [
  { productName: 'test', appId: 'test', parameters: { key: 'own', flag: false } },
  { productName: 'product', appId: 'app', parameters: { key: 'other' } },
]

describe('ParametersService get', () => {
  let service: ParametersService

  beforeEach(async () => {
    ShellCapabilityServiceMock.setCapabilities([Capability.PARAMETERS_TOPIC])
    TestBed.configureTestingModule({
      providers: [provideShellCapabilityServiceMock(), provideAppStateServiceMock()],
    })
    service = TestBed.inject(ParametersService)
    service.parameters$ = FakeTopic.create<ParametersTopicPayload>()
    await service.parameters$.publish({ parameters })
  })

  afterEach(() => {
    ShellCapabilityServiceMock.setCapabilities([])
  })

  it('given a shell without parameters, when get is called, then the default is returned', async () => {
    ShellCapabilityServiceMock.setCapabilities([])

    await expect(service.get('key', 'default')).resolves.toBe('default')
  })

  it('given a parameter of the current MFE, when get is called, then its value is returned', async () => {
    await expect(service.get('key', 'default')).resolves.toBe('own')
  })

  it('given a parameter of another app, when get is called for that app, then its value is returned', async () => {
    await expect(service.get('key', 'default', 'product', 'app')).resolves.toBe('other')
  })

  it('given a parameter set to false, when get is called, then false is returned', async () => {
    await expect(service.get('flag', true)).resolves.toBe(false)
  })

  it('given no value for the name, when get is called, then the default is returned', async () => {
    await expect(service.get('missing', 'default')).resolves.toBe('default')
  })

  it('given no parameters for the app, when get is called with a promised default, then its value is returned', async () => {
    await expect(service.get('key', Promise.resolve('default'), 'product', 'unknown')).resolves.toBe('default')
  })

  it('given a topic was set, when parameters$ is read, then it is the set topic', () => {
    const own = FakeTopic.create<ParametersTopicPayload>()

    service.parameters$ = own

    expect(service.parameters$).toBe(own)
  })
})
