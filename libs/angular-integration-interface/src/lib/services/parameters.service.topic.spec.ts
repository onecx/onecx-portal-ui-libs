import { TestBed } from '@angular/core/testing'
import {
  provideAppStateServiceMock,
  provideShellCapabilityServiceMock,
  ShellCapabilityServiceMock,
} from '@onecx/angular-integration-interface/mocks'
import { ParametersTopic, ParametersTopicPayload } from '@onecx/integration-interface'
import { ParametersService } from './parameters.service'
import { Capability } from './shell-capability.service'

const topics: ParametersTopic[] = []

function createTopic(): ParametersTopic {
  const topic = new ParametersTopic()
  topics.push(topic)
  return topic
}

const payload: ParametersTopicPayload = {
  parameters: [{ productName: 'test', appId: 'test', parameters: { key: 'published' } }],
}

describe('ParametersService parameters topic', () => {
  let service: ParametersService

  beforeEach(() => {
    ShellCapabilityServiceMock.setCapabilities([Capability.PARAMETERS_TOPIC])
    TestBed.configureTestingModule({
      providers: [provideShellCapabilityServiceMock(), provideAppStateServiceMock()],
    })
    service = TestBed.inject(ParametersService)
  })

  afterEach(() => {
    topics.splice(0).forEach((topic) => topic.destroy())
    ShellCapabilityServiceMock.setCapabilities([])
  })

  it('given parameters published by the shell, when get is called, then the published value is returned', async () => {
    const result = service.get('key', 'default')

    await createTopic().publish(payload)

    await expect(result).resolves.toBe('published')
  })

  it('given the service was destroyed, when parameters are published, then they are not received', async () => {
    const received: ParametersTopicPayload[] = []
    const control: ParametersTopicPayload[] = []
    service.parameters$.subscribe((value) => received.push(value))
    createTopic().subscribe((value) => control.push(value))

    service.ngOnDestroy()
    await createTopic().publish(payload)

    await vi.waitFor(() => expect(control).toContainEqual(payload))
    expect(received).toEqual([])
  })

  it('given parameters were never used, when the service is destroyed, then nothing fails', () => {
    expect(() => service.ngOnDestroy()).not.toThrow()
  })
})
