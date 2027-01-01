import { TestBed } from '@angular/core/testing'
import { Icon, IconCache, IconTopic } from '@onecx/integration-interface'
import { IconService } from './icon.service'

const topics: IconTopic[] = []

function createShellTopic() {
  const topic = new IconTopic()
  topics.push(topic)
  const received: Icon[] = []
  topic.subscribe((message) => received.push(message))
  return { topic, received }
}

function cachedIcon(name: string): IconCache {
  return { name, type: 'svg', body: '' }
}

let icons: Record<string, IconCache | null | undefined>
let service: IconService

beforeEach(() => {
  icons = {}
  vi.stubGlobal('onecxIcons', icons)
  service = TestBed.inject(IconService)
})

afterEach(() => {
  topics.splice(0).forEach((topic) => topic.destroy())
  vi.unstubAllGlobals()
})

describe('IconService class names', () => {
  it('given an unknown icon, when its class is requested, then the class is returned and the shell is asked for the icon', async () => {
    const shell = createShellTopic()

    const result = service.requestIconClass('mdi:home')

    expect(result).toBe('onecx-theme-icon-background-before-mdi-home')
    await vi.waitFor(() => expect(shell.received).toEqual([{ type: 'IconRequested', name: 'mdi:home' }]))
  })

  it('given a class type, when the class is requested, then the class of that type is returned', () => {
    const result = service.requestIconClass('prime:check', 'svg')

    expect(result).toBe('onecx-theme-icon-svg-prime-check')
  })
})

describe('IconService asynchronous class names', () => {
  it('given a cached icon, when its class is requested with a type, then the class of that type is returned', async () => {
    icons['mdi:car'] = cachedIcon('mdi:car')

    await expect(service.requestIconClassAsync('mdi:car', 'svg')).resolves.toBe('onecx-theme-icon-svg-mdi-car')
  })

  it('given an icon that does not exist, when its class is requested with a fallback, then the fallback is returned', async () => {
    icons['mdi:ghost'] = null

    await expect(service.requestIconClassAsync('mdi:ghost', 'svg', 'pi pi-question')).resolves.toBe('pi pi-question')
  })

  it('given an icon that is not loaded yet, when the shell delivers it, then its class is returned', async () => {
    const shell = createShellTopic()
    const result = service.requestIconClassAsync('mdi:star')
    icons['mdi:star'] = cachedIcon('mdi:star')

    await shell.topic.publish({ type: 'IconsReceived' })

    await expect(result).resolves.toBe('onecx-theme-icon-background-before-mdi-star')
  })
})

describe('IconService topic', () => {
  it('given a subscriber of the icon topic, when the shell publishes, then the subscriber receives the message', async () => {
    const received: Icon[] = []
    service.iconTopic.subscribe((message) => received.push(message))

    await createShellTopic().topic.publish({ type: 'IconsReceived' })

    await vi.waitFor(() => expect(received).toEqual([{ type: 'IconsReceived' }]))
  })

  it('given a destroyed service, when the shell publishes, then its topic receives nothing', async () => {
    const received: Icon[] = []
    service.iconTopic.subscribe((message) => received.push(message))
    const shell = createShellTopic()

    service.ngOnDestroy()
    await shell.topic.publish({ type: 'IconsReceived' })

    await vi.waitFor(() => expect(shell.received).toEqual([{ type: 'IconsReceived' }]))
    expect(received).toEqual([])
  })
})
