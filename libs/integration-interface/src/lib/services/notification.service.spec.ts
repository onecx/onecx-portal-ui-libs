import type { Notification } from '../topics/notification/v1/notification.model'
import { NotificationTopic } from '../topics/notification/v1/notification.topic'
import { NotificationService } from './notification.service'

const topics: { destroy(): void }[] = []

function createService(): NotificationService {
  const service = new NotificationService()
  topics.push(service)
  return service
}

function createTopic(): NotificationTopic {
  const topic = new NotificationTopic()
  topics.push(topic)
  return topic
}

function notification(id: string): Notification {
  return {
    type: 'info',
    address: 'user',
    headers: {},
    body: {
      id,
      applicationId: 'app',
      senderId: 'sender',
      receiverId: 'receiver',
      persist: false,
      creationData: new Date(0),
      contentMeta: [{ key: 'k', value: 'v' }],
    },
  }
}

function collect(topic: NotificationTopic): Notification[] {
  const received: Notification[] = []
  topic.subscribe((value) => received.push(value))
  return received
}

describe('NotificationService', () => {
  afterEach(() => {
    topics.splice(0).forEach((topic) => topic.destroy())
  })

  it('given a subscriber of the service topic, when a notification is published, then it is received', async () => {
    const service = createService()
    const received = collect(service.notificationTopic)

    await createTopic().publish(notification('1'))

    await vi.waitFor(() => expect(received).toStrictEqual([notification('1')]))
  })

  it('given an assigned topic, when the service topic is read, then it is the assigned one', () => {
    const service = createService()
    const topic = createTopic()

    service.notificationTopic = topic

    expect(service.notificationTopic).toBe(topic)
  })

  it('given a destroyed service, when a notification is published, then its subscriber does not receive it', async () => {
    const service = createService()
    const received = collect(service.notificationTopic)
    const others = collect(createTopic())
    service.destroy()

    await createTopic().publish(notification('1'))

    await vi.waitFor(() => expect(others).toStrictEqual([notification('1')]))
    expect(received).toStrictEqual([])
  })
})
