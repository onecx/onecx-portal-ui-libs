import { TestBed } from '@angular/core/testing'
import { Notification, NotificationTopic } from '@onecx/integration-interface'
import { NotificationService } from './notification.service'

const notification: Notification = {
  type: 'info',
  address: 'address',
  headers: {},
  body: {
    id: '1',
    applicationId: 'app',
    senderId: 'sender',
    receiverId: 'receiver',
    persist: false,
    creationData: new Date(0),
    contentMeta: [{ key: 'key', value: 'value' }],
  },
}

const topics: NotificationTopic[] = []

function createOtherTopic() {
  const topic = new NotificationTopic()
  topics.push(topic)
  const received: Notification[] = []
  topic.subscribe((value) => received.push(value))
  return { topic, received }
}

describe('NotificationService', () => {
  let service: NotificationService

  beforeEach(() => {
    service = TestBed.inject(NotificationService)
  })

  afterEach(() => {
    topics.splice(0).forEach((topic) => topic.destroy())
  })

  it('given another application, when a notification is published on the topic, then the application receives it', async () => {
    const other = createOtherTopic()

    await service.notificationTopic.publish(notification)

    await vi.waitFor(() => expect(other.received).toEqual([notification]))
  })

  it('given a subscriber of the topic, when another application publishes, then the subscriber receives it', async () => {
    const received: Notification[] = []
    service.notificationTopic.subscribe((value) => received.push(value))

    await createOtherTopic().topic.publish(notification)

    await vi.waitFor(() => expect(received).toEqual([notification]))
  })

  it('given a destroyed service, when a notification is published, then its topic receives nothing', async () => {
    const received: Notification[] = []
    service.notificationTopic.subscribe((value) => received.push(value))
    const other = createOtherTopic()

    service.ngOnDestroy()
    await other.topic.publish(notification)

    await vi.waitFor(() => expect(other.received).toEqual([notification]))
    expect(received).toEqual([])
  })
})
