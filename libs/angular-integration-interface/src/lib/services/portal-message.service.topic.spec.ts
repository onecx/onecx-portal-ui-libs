import { TestBed } from '@angular/core/testing'
import { provideTranslateTestingService } from '@onecx/angular-testing'
import { Message, MessageTopic } from '@onecx/integration-interface'
import { PortalMessageService } from './portal-message.service'

const topics: MessageTopic[] = []

function createTopic(): MessageTopic {
  const topic = new MessageTopic()
  topics.push(topic)
  return topic
}

describe('PortalMessageService message topic', () => {
  let service: PortalMessageService

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideTranslateTestingService({ en: {} })] })
    service = TestBed.inject(PortalMessageService)
  })

  afterEach(() => {
    topics.splice(0).forEach((topic) => topic.destroy())
  })

  it('given another app listening, when a message is sent, then it receives the message', async () => {
    const received: Message[] = []
    createTopic().subscribe((message) => received.push(message))

    service.info({ id: 'sent' })

    await vi.waitFor(() => expect(received).toEqual([expect.objectContaining({ id: 'sent', severity: 'info' })]))
  })

  it('given the service was destroyed, when a message is published, then it is not received', async () => {
    const received: Message[] = []
    const control: Message[] = []
    service.message$.subscribe((message) => received.push(message))
    createTopic().subscribe((message) => control.push(message))

    service.ngOnDestroy()
    await createTopic().publish({ id: 'late' })

    await vi.waitFor(() => expect(control).toContainEqual({ id: 'late' }))
    expect(received).toEqual([])
  })

  it('given no message was sent, when the service is destroyed, then nothing fails', () => {
    expect(() => service.ngOnDestroy()).not.toThrow()
  })
})
