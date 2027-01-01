import { map, Observable, Subscriber } from 'rxjs'
import { FakeTopic } from './fake-topic'

const topics: { destroy(): void }[] = []

function track<T extends { destroy(): void }>(topic: T): T {
  topics.push(topic)
  return topic
}

function createTopic(initialValue?: number): FakeTopic<number> {
  return track(new FakeTopic<number>(initialValue))
}

function receivedBy(source: { subscribe(next: (value: number) => void): unknown }): number[] {
  const received: number[] = []
  source.subscribe((value) => received.push(value))
  return received
}

// An rxjs operator that doubles every value. It is also a function, which is what the typing of `lift` asks for.
const doubling = Object.assign((value: number) => value, {
  call(subscriber: Subscriber<number>, source: Observable<number>) {
    return source.pipe(map((value) => value * 2)).subscribe(subscriber)
  },
})

afterEach(() => {
  topics.splice(0).forEach((topic) => topic.destroy())
})

describe('FakeTopic value', () => {
  it('given an initial value, when getValue is called, then the initial value is returned', () => {
    expect(createTopic(1).getValue()).toBe(1)
  })

  it('given an initial value, when another value is published, then getValue returns the new value', async () => {
    const topic = createTopic(1)

    await topic.publish(2)

    expect(topic.getValue()).toBe(2)
  })

  it('given no initial value, when getValue is called, then it throws', () => {
    const topic = createTopic()

    expect(() => topic.getValue()).toThrow('Only possible for FakeTopic with initial value')
  })

  it('given a new topic, when isInitialized is awaited, then it resolves', async () => {
    await expect(createTopic().isInitialized).resolves.toBeUndefined()
  })
})

describe('FakeTopic subscribers', () => {
  it('given a subscriber, when values are published, then it receives them in order', async () => {
    const topic = createTopic()
    const received = receivedBy(topic)

    await topic.publish(1)
    await topic.publish(2)

    expect(received).toEqual([1, 2])
  })

  it('given values published before, when subscribing, then only the latest one is received', async () => {
    const topic = createTopic()
    await topic.publish(1)
    await topic.publish(2)

    expect(receivedBy(topic)).toEqual([2])
  })

  it('given an initial value, when subscribing, then it is received', () => {
    expect(receivedBy(createTopic(1))).toEqual([1])
  })

  it('given a complete callback, when the topic is destroyed, then the subscriber is completed', () => {
    const topic = createTopic()
    const complete = vi.fn()
    topic.subscribe(null, null, complete)

    topic.destroy()

    expect(complete).toHaveBeenCalled()
  })

  it('given a piped operator, when values are published, then the subscriber receives the mapped values', async () => {
    const topic = createTopic(1)
    const received = receivedBy(topic.pipe<Observable<number>>(map((value: number) => value * 2)))

    await topic.publish(2)

    expect(received).toEqual([2, 4])
  })

  it('given the observable of a topic, when a value is published, then the observable emits it', async () => {
    const topic = createTopic()
    const received = receivedBy(topic.asObservable())

    await topic.publish(1)

    expect(received).toEqual([1])
  })
})

describe('FakeTopic rxjs compatibility', () => {
  it('given a topic, when its source is subscribed, then published values are emitted', async () => {
    const topic = createTopic()
    const received = receivedBy(topic.source)

    await topic.publish(1)

    expect(received).toEqual([1])
  })

  it('given a topic, when its operator is read, then there is none', () => {
    expect(createTopic().operator).toBeUndefined()
  })

  it('given an rxjs operator, when it is lifted, then subscribers receive the transformed values', () => {
    const lifted = createTopic(1).lift<number>(doubling)

    expect(receivedBy(lifted)).toEqual([2])
  })

  it('given forEach is running, when values are published, then the callback receives them', async () => {
    const topic = createTopic()
    const received: number[] = []

    const done = topic.forEach((value) => received.push(value))
    await topic.publish(1)
    topic.destroy()
    await done

    expect(received).toEqual([1])
  })

  it('given a pending toPromise, when the topic is destroyed, then it resolves with the last value', async () => {
    const topic = createTopic(1)

    const last = topic.toPromise()
    await topic.publish(3)
    topic.destroy()

    await expect(last).resolves.toBe(3)
  })
})

describe('FakeTopic.create', () => {
  it('given an initial value, when a value is published, then a subscriber receives both', async () => {
    const topic = track(FakeTopic.create<number>(1))
    const received = receivedBy(topic)

    await topic.publish(2)

    expect(received).toEqual([1, 2])
  })
})
