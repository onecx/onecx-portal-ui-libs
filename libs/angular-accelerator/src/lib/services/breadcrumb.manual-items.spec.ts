import { TestBed } from '@angular/core/testing'
import { TranslateService } from '@ngx-translate/core'
import { Topic } from '@onecx/accelerator'
import { provideTranslateTestingService } from '@onecx/angular-testing'
import { MenuItem } from '@openng/optimus-ui/api'
import { BreadcrumbService } from './breadcrumb.service'

const TRANSLATIONS = { en: { HOME: 'Home', HOME_T: 'Go home', ORDERS: 'Orders' } }

describe('BreadcrumbService manual breadcrumbs', () => {
  const otherApplicationTopics: Topic<{ menuItems: MenuItem[] }>[] = []

  afterEach(() => {
    otherApplicationTopics.splice(0).forEach((topic) => topic.destroy())
  })

  function createService(): BreadcrumbService {
    TestBed.configureTestingModule({ providers: [provideTranslateTestingService(TRANSLATIONS)] })
    TestBed.inject(TranslateService).use('en')
    return TestBed.inject(BreadcrumbService)
  }

  /** Records every manual breadcrumb list the service delivers. */
  function recordManualItems(service: BreadcrumbService): MenuItem[][] {
    const delivered: MenuItem[][] = []
    service.itemsHandler.subscribe((items) => delivered.push(items))
    return delivered
  }

  it('given an item with a label key and a title key, when the items are set, then the item is delivered with the translated label and title', async () => {
    const service = createService()
    const delivered = recordManualItems(service)

    service.setItems([{ labelKey: 'HOME', titleKey: 'HOME_T' }])

    await vi.waitFor(() =>
      expect(delivered).toEqual([[{ labelKey: 'HOME', titleKey: 'HOME_T', label: 'Home', title: 'Go home' }]])
    )
  })

  it('given items without translation keys, when the items are set, then they are delivered as passed', async () => {
    const service = createService()
    const delivered = recordManualItems(service)

    service.setItems([{ routerLink: '/a' }, { url: 'https://example.org' }])

    await vi.waitFor(() => expect(delivered).toStrictEqual([[{ routerLink: '/a' }, { url: 'https://example.org' }]]))
  })

  it('given two items with different label keys, when the items are set, then both are translated and keep their order', async () => {
    const service = createService()
    const delivered = recordManualItems(service)

    service.setItems([{ labelKey: 'HOME' }, { labelKey: 'ORDERS' }])

    await vi.waitFor(() =>
      expect(delivered).toEqual([
        [
          { labelKey: 'HOME', label: 'Home' },
          { labelKey: 'ORDERS', label: 'Orders' },
        ],
      ])
    )
  })

  it('given an item with a label key, a link and an icon, when the items are set, then the link and the icon are kept', async () => {
    const service = createService()
    const delivered = recordManualItems(service)

    service.setItems([{ labelKey: 'HOME', routerLink: '/home', icon: 'pi pi-home' }])

    await vi.waitFor(() =>
      expect(delivered).toEqual([[{ labelKey: 'HOME', label: 'Home', routerLink: '/home', icon: 'pi pi-home' }]])
    )
  })

  it('given an item with a title key only next to a translated item, when the items are set, then it gets the title and no label', async () => {
    const service = createService()
    const delivered = recordManualItems(service)

    service.setItems([{ labelKey: 'HOME' }, { titleKey: 'HOME_T', icon: 'pi pi-home' }])

    await vi.waitFor(() =>
      expect(delivered).toStrictEqual([
        [
          { labelKey: 'HOME', label: 'Home', title: undefined },
          { titleKey: 'HOME_T', icon: 'pi pi-home', label: undefined, title: 'Go home' },
        ],
      ])
    )
  })

  it('given two subscribers of the manual breadcrumbs, when the items are set, then both receive them', async () => {
    const service = createService()
    const deliveredToFirst = recordManualItems(service)
    const deliveredToSecond = recordManualItems(service)

    service.setItems([{ routerLink: '/orders' }])

    await vi.waitFor(() =>
      expect([deliveredToFirst, deliveredToSecond]).toEqual([
        [[{ routerLink: '/orders' }]],
        [[{ routerLink: '/orders' }]],
      ])
    )
  })

  it('given items were set, when other items are set, then the other items are delivered last', async () => {
    const service = createService()
    const delivered = recordManualItems(service)
    service.setItems([{ labelKey: 'HOME' }])

    service.setItems([{ routerLink: '/orders' }])

    await vi.waitFor(() =>
      expect(delivered).toEqual([[{ labelKey: 'HOME', label: 'Home' }], [{ routerLink: '/orders' }]])
    )
  })

  it('given another application that listens to the manual breadcrumbs topic, when the items are set, then it receives them', async () => {
    const otherApplication = new Topic<{ menuItems: MenuItem[] }>('manualBreadcrumbs', 1)
    otherApplicationTopics.push(otherApplication)
    const received: { menuItems: MenuItem[] }[] = []
    otherApplication.subscribe((manualBreadcrumbs) => received.push(manualBreadcrumbs))

    createService().setItems([{ routerLink: '/orders' }])

    await vi.waitFor(() => expect(received).toEqual([{ menuItems: [{ routerLink: '/orders' }] }]))
  })

  it('given a subscriber of a destroyed service, when a new service sets items, then only the subscriber of the new service receives them', async () => {
    const deliveredByDestroyed = recordManualItems(createService())
    TestBed.resetTestingModule()
    const service = createService()
    const delivered = recordManualItems(service)

    service.setItems([{ routerLink: '/orders' }])

    await vi.waitFor(() => expect(delivered).toEqual([[{ routerLink: '/orders' }]]))
    expect(deliveredByDestroyed).toEqual([])
  })
})
