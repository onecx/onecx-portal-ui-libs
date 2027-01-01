import { TestBed } from '@angular/core/testing'
import { CurrentThemeTopic, Theme } from '@onecx/integration-interface'
import { ThemeService } from './theme.service'

const theme: Theme = { id: '1', name: 'dark' }

const topics: CurrentThemeTopic[] = []

function createTopic() {
  const topic = new CurrentThemeTopic()
  topics.push(topic)
  const received: Theme[] = []
  topic.subscribe((value) => received.push(value))
  return { topic, received }
}

describe('ThemeService', () => {
  let service: ThemeService

  beforeEach(() => {
    service = TestBed.inject(ThemeService)
  })

  afterEach(() => {
    topics.splice(0).forEach((topic) => topic.destroy())
  })

  it('given a published current theme, when a subscriber reads it, then it receives the theme', async () => {
    await createTopic().topic.publish(theme)
    const received: Theme[] = []

    service.currentTheme$.subscribe((value) => received.push(value))

    await vi.waitFor(() => expect(received).toEqual([theme]))
  })

  it('given a replaced topic, when the current theme topic is read, then the replacement is returned', () => {
    const replacement = createTopic().topic

    service.currentTheme$ = replacement

    expect(service.currentTheme$).toBe(replacement)
  })

  it('given a destroyed service, when a theme is published, then its topic receives nothing', async () => {
    const received: Theme[] = []
    service.currentTheme$.subscribe((value) => received.push(value))
    const other = createTopic()

    service.ngOnDestroy()
    await other.topic.publish(theme)

    await vi.waitFor(() => expect(other.received).toEqual([theme]))
    expect(received).toEqual([])
  })

  it('given a topic that was never read, when the service is destroyed, then nothing fails', () => {
    expect(() => service.ngOnDestroy()).not.toThrow()
  })
})
