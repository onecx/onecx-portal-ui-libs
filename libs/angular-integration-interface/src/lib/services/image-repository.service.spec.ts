import { TestBed } from '@angular/core/testing'
import {
  ImageRepositoryInfo,
  ImageRepositoryService as ImageRepositoryInterface,
  ImageRepositoryTopic,
} from '@onecx/integration-interface'
import { ImageRepositoryService } from './image-repository.service'

const IMAGES: ImageRepositoryInfo = { images: { logo: '/logo-url' } }

const topics: ImageRepositoryTopic[] = []

function createShellTopic() {
  const topic = new ImageRepositoryTopic()
  topics.push(topic)
  const received: ImageRepositoryInfo[] = []
  topic.subscribe((info) => received.push(info))
  return { topic, received }
}

describe('ImageRepositoryService', () => {
  let service: ImageRepositoryService

  beforeEach(() => {
    service = TestBed.inject(ImageRepositoryService)
  })

  afterEach(() => {
    topics.splice(0).forEach((topic) => topic.destroy())
    vi.restoreAllMocks()
  })

  it('given published images, when the URL of a known image is requested, then its URL is returned', async () => {
    await createShellTopic().topic.publish(IMAGES)

    await expect(service.getUrl(['unknown', 'logo'])).resolves.toBe('/logo-url')
  })

  it('given published images, when an unknown image is requested with a fallback, then the fallback is returned', async () => {
    await createShellTopic().topic.publish(IMAGES)

    await expect(service.getUrl(['unknown'], '/fallback-url')).resolves.toBe('/fallback-url')
  })

  it('given no fallback, when a URL is requested, then the image repository is asked for the names only', async () => {
    const getUrl = vi.spyOn(ImageRepositoryInterface.prototype, 'getUrl').mockResolvedValue('/logo-url')

    const result = await service.getUrl(['logo'])

    expect(result).toBe('/logo-url')
    expect(getUrl).toHaveBeenCalledWith(['logo'])
  })

  it('given a subscriber of the repository topic, when the shell publishes images, then the subscriber receives them', async () => {
    const received: ImageRepositoryInfo[] = []
    service.imageRepositoryTopic.subscribe((info) => received.push(info))

    await createShellTopic().topic.publish(IMAGES)

    await vi.waitFor(() => expect(received).toEqual([IMAGES]))
  })

  it('given a destroyed service, when the shell publishes images, then its topic receives nothing', async () => {
    const received: ImageRepositoryInfo[] = []
    service.imageRepositoryTopic.subscribe((info) => received.push(info))
    const shell = createShellTopic()

    service.ngOnDestroy()
    await shell.topic.publish(IMAGES)

    await vi.waitFor(() => expect(shell.received).toEqual([IMAGES]))
    expect(received).toEqual([])
  })
})
