import { FakeTopic, ensureProperty } from '@onecx/accelerator'
import type { Icon, IconCache } from '../topics/icons/v1/icon.model'
import { IconTopic } from '../topics/icons/v1/icon.topic'
import { ensureIconCache, generateClassName, IconService, normalizeIconName } from './icon.service'
import '../declarations'

const topics: IconTopic[] = []
const services: IconService[] = []

function createTopic(): IconTopic {
  const topic = new IconTopic()
  topics.push(topic)
  return topic
}

function cachedIcon(name: string): IconCache {
  return { name, type: 'svg', body: '<path/>' }
}

function fillCache(name: string, icon: IconCache | null): void {
  const scope = ensureProperty(globalThis, ['onecxIcons'], {})
  Object.assign(scope.onecxIcons, { [name]: icon })
}

function collect(topic: IconTopic): Icon[] {
  const received: Icon[] = []
  topic.subscribe((message) => received.push(message))
  return received
}

function createDefaultService(): IconService {
  const service = new IconService()
  services.push(service)
  return service
}

function createService() {
  const service = createDefaultService()
  service.iconTopic = FakeTopic.create<Icon>()
  const published: Icon[] = []
  service.iconTopic.subscribe((message) => published.push(message))
  return { service, published }
}

describe('IconService', () => {
  beforeEach(() => {
    vi.stubGlobal('onecxIcons', undefined)
  })

  afterEach(() => {
    topics.splice(0).forEach((topic) => topic.destroy())
    services.splice(0).forEach((service) => service.destroy())
    vi.unstubAllGlobals()
  })

  describe('generateClassName', () => {
    it('given a name and a class type, when the class name is generated, then it contains both', () => {
      expect(generateClassName('mdi:car-tire_2', 'svg')).toBe('onecx-theme-icon-svg-mdi-car-tire_2')
    })

    it('given a name with runs of special characters, when it is normalized, then each run becomes one dash', () => {
      expect(normalizeIconName('mdi::Home@battery!')).toBe('mdi-Home-battery-')
    })
  })

  describe('requestIconClass', () => {
    it('given an unknown icon, when it is requested, then the class is returned and an icon request is published', () => {
      const { service, published } = createService()

      const className = service.requestIconClass('mdi:home', 'background')

      expect(className).toBe('onecx-theme-icon-background-mdi-home')
      expect(published).toStrictEqual([{ type: 'IconRequested', name: 'mdi:home' }])
    })

    it('given no class type, when an icon is requested, then the background-before class is returned', () => {
      const { service } = createService()

      expect(service.requestIconClass('mdi:home')).toBe('onecx-theme-icon-background-before-mdi-home')
    })

    it('given an already requested icon, when it is requested again, then no second request is published', () => {
      const { service, published } = createService()

      service.requestIconClass('mdi:home')
      service.requestIconClass('mdi:home')

      expect(published).toStrictEqual([{ type: 'IconRequested', name: 'mdi:home' }])
    })

    it('given a filled cache, when a new service requests the cached icon, then the cache is kept', () => {
      fillCache('mdi:home', cachedIcon('mdi:home'))
      const { service, published } = createService()

      service.requestIconClass('mdi:home')
      service.requestIconClass('mdi:car')

      expect(published).toStrictEqual([{ type: 'IconRequested', name: 'mdi:car' }])
    })

    it('given the icon cache was removed, when an icon is requested, then the class is still returned', () => {
      const { service } = createService()
      vi.stubGlobal('onecxIcons', undefined)

      expect(service.requestIconClass('mdi:home', 'svg')).toBe('onecx-theme-icon-svg-mdi-home')
    })

    it('given no assigned topic, when an icon is requested, then other icon topics receive the request', async () => {
      const service = createDefaultService()
      const received = collect(createTopic())

      service.requestIconClass('mdi:home')

      await vi.waitFor(() => expect(received).toStrictEqual([{ type: 'IconRequested', name: 'mdi:home' }]))
    })
  })

  describe('requestIconClassAsync', () => {
    it('given a cached icon, when it is requested, then its class is returned', async () => {
      fillCache('mdi:car', cachedIcon('mdi:car'))
      const { service } = createService()

      await expect(service.requestIconClassAsync('mdi:car', 'svg')).resolves.toBe('onecx-theme-icon-svg-mdi-car')
    })

    it('given a missing icon and a fallback, when it is requested, then the fallback is returned', async () => {
      fillCache('mdi:ghost', null)
      const { service } = createService()

      await expect(service.requestIconClassAsync('mdi:ghost', 'svg', 'pi pi-question')).resolves.toBe('pi pi-question')
    })

    it('given a missing icon and no fallback, when it is requested, then null is returned', async () => {
      fillCache('mdi:ghost', null)
      const { service } = createService()

      await expect(service.requestIconClassAsync('mdi:ghost')).resolves.toBeNull()
    })

    it('given a pending request, when the icon is received, then its class is returned', async () => {
      const { service } = createService()
      const result = service.requestIconClassAsync('prime:check', 'background')

      fillCache('prime:check', cachedIcon('prime:check'))
      await service.iconTopic.publish({ type: 'IconsReceived' })

      await expect(result).resolves.toBe('onecx-theme-icon-background-prime-check')
    })

    it.each([
      { fallback: 'pi pi-question', expected: 'pi pi-question' },
      { fallback: undefined, expected: null },
    ])(
      'given a pending request with fallback $fallback, when the icon is received as missing, then $expected is returned',
      async ({ fallback, expected }) => {
        const { service } = createService()
        const result = service.requestIconClassAsync('mdi:unknown', 'svg', fallback)

        fillCache('mdi:unknown', null)
        await service.iconTopic.publish({ type: 'IconsReceived' })

        await expect(result).resolves.toBe(expected)
      }
    )

    it('given a pending request, when other icons are received first, then it waits for the requested icon', async () => {
      const { service } = createService()
      const result = service.requestIconClassAsync('mdi:late', 'svg')

      await service.iconTopic.publish({ type: 'IconsReceived' })
      fillCache('mdi:late', cachedIcon('mdi:late'))
      await service.iconTopic.publish({ type: 'IconsReceived' })

      await expect(result).resolves.toBe('onecx-theme-icon-svg-mdi-late')
    })

    it('given a pending request, when another request is published, then it waits for received icons', async () => {
      const { service } = createService()
      const result = service.requestIconClassAsync('mdi:late', 'svg')

      fillCache('mdi:late', null)
      await service.iconTopic.publish({ type: 'IconRequested', name: 'mdi:other' })
      fillCache('mdi:late', cachedIcon('mdi:late'))
      await service.iconTopic.publish({ type: 'IconsReceived' })

      await expect(result).resolves.toBe('onecx-theme-icon-svg-mdi-late')
    })
  })

  describe('without the icon cache', () => {
    it('given a removed cache, when the icon arrives later, then its class is returned', async () => {
      const { service } = createService()
      vi.stubGlobal('onecxIcons', undefined)
      const result = service.requestIconClassAsync('mdi:late', 'svg')

      await service.iconTopic.publish({ type: 'IconsReceived' })
      fillCache('mdi:late', cachedIcon('mdi:late'))
      await service.iconTopic.publish({ type: 'IconsReceived' })

      await expect(result).resolves.toBe('onecx-theme-icon-svg-mdi-late')
    })

    it('given a cache removed as the icon arrives, when the request resolves, then the fallback is returned', async () => {
      const { service } = createService()
      const result = service.requestIconClassAsync('mdi:late', 'svg', 'pi pi-question')
      fillCache('mdi:late', cachedIcon('mdi:late'))

      service.iconTopic.publish({ type: 'IconsReceived' })
      vi.stubGlobal('onecxIcons', undefined)

      await expect(result).resolves.toBe('pi pi-question')
    })
  })

  it('given a destroyed service, when icons are received, then its subscriber does not receive them', async () => {
    const service = createDefaultService()
    const received = collect(service.iconTopic)
    const others = collect(createTopic())
    service.destroy()

    await createTopic().publish({ type: 'IconsReceived' })

    await vi.waitFor(() => expect(others).toStrictEqual([{ type: 'IconsReceived' }]))
    expect(received).toStrictEqual([])
  })

  it('given no icon cache, when ensureIconCache is called, then icons are only requested once', () => {
    const { service, published } = createService()
    vi.stubGlobal('onecxIcons', undefined)

    ensureIconCache()
    service.requestIconClass('mdi:home')
    service.requestIconClass('mdi:home')

    expect(published).toStrictEqual([{ type: 'IconRequested', name: 'mdi:home' }])
  })
})
