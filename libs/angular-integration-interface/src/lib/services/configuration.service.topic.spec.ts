import { provideHttpClient } from '@angular/common/http'
import { TestBed } from '@angular/core/testing'
import { Config, ConfigurationTopic } from '@onecx/integration-interface'
import { APP_CONFIG } from '../api/injection-tokens'
import { ConfigurationService } from './configuration.service'

const topics: ConfigurationTopic[] = []

function createTopic(): ConfigurationTopic {
  const topic = new ConfigurationTopic()
  topics.push(topic)
  return topic
}

describe('ConfigurationService configuration topic', () => {
  let configuration: ConfigurationService

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), { provide: APP_CONFIG, useValue: { skipRemoteConfigLoad: 'true' } }],
    })
    configuration = TestBed.inject(ConfigurationService)
  })

  afterEach(() => {
    topics.splice(0).forEach((topic) => topic.destroy())
  })

  it('given an uninitialised service, when init runs, then isInitialized resolves', async () => {
    const resolved = vi.fn()
    configuration.isInitialized.then(resolved)
    const before = resolved.mock.calls.length

    await configuration.init()

    await vi.waitFor(() => expect(resolved).toHaveBeenCalled())
    expect(before).toBe(0)
  })

  it('given the service was destroyed, when a config is published, then the service does not receive it', async () => {
    const received: Config[] = []
    const control: Config[] = []
    configuration.config$.subscribe((config) => received.push(config))
    createTopic().subscribe((config) => control.push(config))

    configuration.ngOnDestroy()
    await createTopic().publish({ a: 'late' })

    await vi.waitFor(() => expect(control).toContainEqual({ a: 'late' }))
    expect(received).toEqual([])
  })

  it('given no config was used, when the service is destroyed, then nothing fails', () => {
    expect(() => configuration.ngOnDestroy()).not.toThrow()
  })
})
