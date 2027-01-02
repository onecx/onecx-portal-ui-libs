import { TestBed } from '@angular/core/testing'
import { Route, Router } from '@angular/router'
import { TranslateService } from '@ngx-translate/core'
import { throwError } from 'rxjs'
import { BreadcrumbTestApp, PageComponent, createBreadcrumbService } from './breadcrumb.spec-setup'

const ORDERS_PAGE: Route = { path: 'orders', component: PageComponent, data: { breadcrumb: 'ORDERS' } }
const CUSTOMERS_PAGE: Route = { path: 'customers', component: PageComponent, data: { breadcrumb: 'CUSTOMERS' } }

const SHOP: BreadcrumbTestApp = {
  routes: [
    {
      path: 'shop',
      component: PageComponent,
      data: { mfeInfo: { productName: 'SHOP', baseHref: '/shop' } },
      children: [ORDERS_PAGE],
    },
    CUSTOMERS_PAGE,
  ],
  url: '/shop/orders',
  translations: {
    en: { SHOP: 'Shop', ORDERS: 'Orders', CUSTOMERS: 'Customers', GROUP: { CHILD: 'Child' } },
    de: { SHOP: 'Laden', ORDERS: 'Bestellungen' },
  },
}

function singlePage(breadcrumbData: Route['data']): BreadcrumbTestApp {
  return { ...SHOP, routes: [{ path: 'page', component: PageComponent, data: breadcrumbData }], url: '/page' }
}

describe('BreadcrumbService translated breadcrumb labels', () => {
  function failNextTranslationLoad(): void {
    vi.spyOn(TestBed.inject(TranslateService), 'get').mockReturnValueOnce(throwError(() => new Error('load failed')))
  }

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('given labels that are translation keys, when the service is created, then the translated texts are listed', async () => {
    const service = await createBreadcrumbService(SHOP)

    expect(service.generatedItemsSource.value).toEqual([
      { label: 'Shop', routerLink: '/shop' },
      { label: 'Orders', routerLink: '/shop/orders' },
    ])
  })

  it('given a label without a translation, when the service is created, then the label is listed as it is', async () => {
    const service = await createBreadcrumbService(singlePage({ breadcrumb: 'Plain label' }))

    expect(service.generatedItemsSource.value).toEqual([{ label: 'Plain label', routerLink: '/page' }])
  })

  it('given a label that is the key of a translation group, when the service is created, then the key is listed', async () => {
    const service = await createBreadcrumbService(singlePage({ breadcrumb: 'GROUP' }))

    expect(service.generatedItemsSource.value).toEqual([{ label: 'GROUP', routerLink: '/page' }])
  })

  it('given a breadcrumb function that returns a translation key, when the service is created, then its translation is listed', async () => {
    const service = await createBreadcrumbService(singlePage({ breadcrumb: 'Page', breadcrumbFn: () => 'ORDERS' }))

    expect(service.generatedItemsSource.value).toEqual([{ label: 'Orders', routerLink: '/page' }])
  })

  it('given translated breadcrumbs, when the language changes, then the whole trail is listed in the new language', async () => {
    const service = await createBreadcrumbService(SHOP)

    TestBed.inject(TranslateService).use('de')

    expect(service.generatedItemsSource.value).toEqual([
      { label: 'Laden', routerLink: '/shop' },
      { label: 'Bestellungen', routerLink: '/shop/orders' },
    ])
  })

  it('given a label whose translation is missing, when the translation is added later, then the translated text is listed', async () => {
    const service = await createBreadcrumbService(singlePage({ breadcrumb: 'LATE' }))

    TestBed.inject(TranslateService).setTranslation('en', { LATE: 'Loaded late' }, true)

    expect(service.generatedItemsSource.value).toEqual([{ label: 'Loaded late', routerLink: '/page' }])
  })

  it('given the translations cannot be loaded, when breadcrumbs are generated, then the untranslated labels are listed', async () => {
    const service = await createBreadcrumbService(SHOP)
    failNextTranslationLoad()

    await TestBed.inject(Router).navigateByUrl('/customers')

    expect(service.generatedItemsSource.value).toEqual([{ label: 'CUSTOMERS', routerLink: '/customers' }])
  })

  it('given a failed translation load, when a later navigation ends, then its breadcrumbs are translated again', async () => {
    const service = await createBreadcrumbService(SHOP)
    failNextTranslationLoad()
    await TestBed.inject(Router).navigateByUrl('/customers')

    await TestBed.inject(Router).navigateByUrl('/shop/orders')

    expect(service.generatedItemsSource.value).toEqual([
      { label: 'Shop', routerLink: '/shop' },
      { label: 'Orders', routerLink: '/shop/orders' },
    ])
  })
})
