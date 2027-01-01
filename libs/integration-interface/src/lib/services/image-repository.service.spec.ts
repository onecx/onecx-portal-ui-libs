import { FakeTopic, Topic } from '@onecx/accelerator'
import type { ImageRepositoryInfo } from '../topics/image-repository/image-repository.model'
import { ImageRepositoryTopic } from '../topics/image-repository/image-repository.topic'
import { ImageRepositoryService } from './image-repository.service'

const FALLBACK = '/fallback-url'
const INFO: ImageRepositoryInfo = { images: { logo: '/logo-url', favicon: '/favicon-url' } }

const topics: { destroy(): void }[] = []

function createTopic<T extends { destroy(): void }>(topic: T): T {
  topics.push(topic)
  return topic
}

function createDefaultService(): ImageRepositoryService {
  const service = new ImageRepositoryService()
  topics.push(service)
  return service
}

function createService(info?: ImageRepositoryInfo): ImageRepositoryService {
  const service = createDefaultService()
  service.imageRepositoryTopic = FakeTopic.create<ImageRepositoryInfo>(info)
  return service
}

function collect(topic: ImageRepositoryTopic): ImageRepositoryInfo[] {
  const received: ImageRepositoryInfo[] = []
  topic.subscribe((value) => received.push(value))
  return received
}

describe('ImageRepositoryService', () => {
  afterEach(() => {
    topics.splice(0).forEach((topic) => topic.destroy())
  })

  it('given a repository with the image, when its url is requested, then the url is returned', async () => {
    await expect(createService(INFO).getUrl(['favicon'])).resolves.toBe('/favicon-url')
  })

  it('given several names, when the url is requested, then the first known name wins', async () => {
    await expect(createService(INFO).getUrl(['unknown', 'favicon', 'logo'])).resolves.toBe('/favicon-url')
  })

  it('given an unknown name and a fallback, when the url is requested, then the fallback is returned', async () => {
    await expect(createService(INFO).getUrl(['unknown'], FALLBACK)).resolves.toBe(FALLBACK)
  })

  it('given an unknown name and no fallback, when the url is requested, then undefined is returned', async () => {
    await expect(createService(INFO).getUrl(['unknown'])).resolves.toBeUndefined()
  })

  it('given an empty repository, when a url is requested, then the fallback is returned', async () => {
    await expect(createService({ images: {} }).getUrl(['logo'], FALLBACK)).resolves.toBe(FALLBACK)
  })

  it('given an empty repository, when an inherited object name is requested, then the fallback is returned', async () => {
    await expect(createService({ images: {} }).getUrl(['toString'], FALLBACK)).resolves.toBe(FALLBACK)
  })

  it('given no names and nothing published, when a url is requested, then the fallback is returned', async () => {
    await expect(createService().getUrl([], FALLBACK)).resolves.toBe(FALLBACK)
  })

  it('given no assigned topic, when another application publishes the repository, then its url is returned', async () => {
    const service = createDefaultService()
    const result = service.getUrl(['logo'])

    await createTopic(new ImageRepositoryTopic()).publish(INFO)

    await expect(result).resolves.toBe('/logo-url')
  })

  it('given a publisher that sends no images, when a url is requested, then the fallback is returned', async () => {
    const service = createDefaultService()
    const result = service.getUrl(['logo'], FALLBACK)

    // Models a publisher outside the typed contract: the topic is a channel between applications.
    await createTopic(new Topic<object>('imageRepository', 1)).publish({})

    await expect(result).resolves.toBe(FALLBACK)
  })

  it('given a destroyed service, when the repository is published, then its subscriber does not receive it', async () => {
    const service = createDefaultService()
    const received = collect(service.imageRepositoryTopic)
    const others = collect(createTopic(new ImageRepositoryTopic()))
    service.destroy()

    await createTopic(new ImageRepositoryTopic()).publish(INFO)

    await vi.waitFor(() => expect(others).toStrictEqual([INFO]))
    expect(received).toStrictEqual([])
  })
})
