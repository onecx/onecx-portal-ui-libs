/**
 * @vitest-environment jsdom
 */
import { TopicPublisher } from './topic-publisher'

describe('TopicPublisher publish', () => {
  it('given no receiver when publish is awaited then it resolves', async () => {
    const publisher = new TopicPublisher<string>('no-receiver', 1)

    await expect(publisher.publish('a')).resolves.toBeUndefined()
  })
})
