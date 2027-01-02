import { TestBed } from '@angular/core/testing'
import { Data, ParamMap, Route, Router, UrlSegment } from '@angular/router'
import { PageComponent, createBreadcrumbService, recordGeneratedItems } from './breadcrumb.spec-setup'

const ORDERS_PAGE: Route = { path: 'orders', component: PageComponent, data: { breadcrumb: 'Orders' } }

function shopRoute(mfeInfo: Data, children: Route[] = [ORDERS_PAGE]): Route {
  return { path: 'shop', component: PageComponent, data: { mfeInfo: { baseHref: '/shop', ...mfeInfo } }, children }
}

describe('BreadcrumbService generated breadcrumbs', () => {
  describe('product breadcrumb', () => {
    it('given a product page, when the service is created, then the product and the page are listed with their links', async () => {
      const service = await createBreadcrumbService({
        routes: [shopRoute({ productName: 'Shop' })],
        url: '/shop/orders',
      })

      expect(service.generatedItemsSource.value).toEqual([
        { label: 'Shop', routerLink: '/shop' },
        { label: 'Orders', routerLink: '/shop/orders' },
      ])
    })

    it('given a product with a display name, when the service is created, then the product is listed with its display name', async () => {
      const service = await createBreadcrumbService({
        routes: [shopRoute({ productName: 'shop-ui', displayName: 'Shop' })],
        url: '/shop/orders',
      })

      expect(service.generatedItemsSource.value[0]).toEqual({ label: 'Shop', routerLink: '/shop' })
    })

    it('given a product with an empty display name, when the service is created, then the product is listed with its product name', async () => {
      const service = await createBreadcrumbService({
        routes: [shopRoute({ productName: 'Shop', displayName: '' })],
        url: '/shop/orders',
      })

      expect(service.generatedItemsSource.value[0]).toEqual({ label: 'Shop', routerLink: '/shop' })
    })

    it('given a product without a name, when the service is created, then only the page is listed', async () => {
      const service = await createBreadcrumbService({ routes: [shopRoute({})], url: '/shop/orders' })

      expect(service.generatedItemsSource.value).toEqual([{ label: 'Orders', routerLink: '/shop/orders' }])
    })

    it('given a product route with own breadcrumb data at its base href, when the service is created, then the product is listed once', async () => {
      const service = await createBreadcrumbService({
        routes: [
          {
            path: 'shop',
            component: PageComponent,
            data: { mfeInfo: { productName: 'Shop', baseHref: '/shop' }, breadcrumb: 'Shop home' },
            children: [ORDERS_PAGE],
          },
        ],
        url: '/shop/orders',
      })

      expect(service.generatedItemsSource.value).toEqual([
        { label: 'Shop', routerLink: '/shop' },
        { label: 'Orders', routerLink: '/shop/orders' },
      ])
    })

    it('given a product route matched with a segment outside its base href, when the service is created, then that route is listed after the product', async () => {
      const matchedRoute: Route = {
        matcher: (segments: UrlSegment[]) => ({ consumed: segments.slice(0, 2) }),
        component: PageComponent,
        data: { mfeInfo: { productName: 'Shop', baseHref: '/shop' }, breadcrumb: 'Archive' },
        children: [ORDERS_PAGE],
      }

      const service = await createBreadcrumbService({ routes: [matchedRoute], url: '/shop/archive/orders' })

      expect(service.generatedItemsSource.value).toEqual([
        { label: 'Shop', routerLink: '/shop' },
        { label: 'Archive', routerLink: '/shop/archive' },
        { label: 'Orders', routerLink: '/shop/archive/orders' },
      ])
    })
    it('given a matched product route with own breadcrumb data, when its URL ends with a slash, then the product is listed once', async () => {
      const matchedRoute: Route = {
        matcher: (segments: UrlSegment[]) => ({ consumed: segments }),
        component: PageComponent,
        data: { mfeInfo: { productName: 'Shop', baseHref: '/shop' }, breadcrumb: 'Shop home' },
      }

      const service = await createBreadcrumbService({ routes: [matchedRoute], url: '/shop/' })

      expect(service.generatedItemsSource.value).toEqual([{ label: 'Shop', routerLink: '/shop' }])
    })
  })

  describe('page breadcrumbs', () => {
    it('given a page outside a product, when the service is created, then the page is listed', async () => {
      const service = await createBreadcrumbService({ routes: [ORDERS_PAGE], url: '/orders' })

      expect(service.generatedItemsSource.value).toEqual([{ label: 'Orders', routerLink: '/orders' }])
    })

    it('given a page below another page, when the service is created, then both are listed from the outer to the inner page', async () => {
      const detailPage: Route = { path: ':id', component: PageComponent, data: { breadcrumb: 'Order' } }

      const service = await createBreadcrumbService({
        routes: [{ ...ORDERS_PAGE, children: [detailPage] }],
        url: '/orders/7',
      })

      expect(service.generatedItemsSource.value).toEqual([
        { label: 'Orders', routerLink: '/orders' },
        { label: 'Order', routerLink: '/orders/7' },
      ])
    })

    it('given a route with a breadcrumb function, when the service is created, then the label is built from the route data and parameters', async () => {
      const breadcrumbFn = (data: Data, params: ParamMap) => `${data['breadcrumb']} ${params.get('id')}`

      const service = await createBreadcrumbService({
        routes: [{ path: 'items/:id', component: PageComponent, data: { breadcrumb: 'Item', breadcrumbFn } }],
        url: '/items/42',
      })

      expect(service.generatedItemsSource.value).toEqual([{ label: 'Item 42', routerLink: '/items/42' }])
    })

    it('given a route with a breadcrumb function but without breadcrumb data, when the service is created, then the route is left out', async () => {
      const service = await createBreadcrumbService({
        routes: [
          shopRoute({ productName: 'Shop' }, [
            { path: 'orders', component: PageComponent, data: { breadcrumbFn: () => 'Orders' } },
          ]),
        ],
        url: '/shop/orders',
      })

      expect(service.generatedItemsSource.value).toEqual([{ label: 'Shop', routerLink: '/shop' }])
    })

    it('given a breadcrumb function that returns an empty label, when the service is created, then the route is left out', async () => {
      const service = await createBreadcrumbService({
        routes: [
          shopRoute({ productName: 'Shop' }, [
            { ...ORDERS_PAGE, data: { breadcrumb: 'Orders', breadcrumbFn: () => '' } },
          ]),
        ],
        url: '/shop/orders',
      })

      expect(service.generatedItemsSource.value).toEqual([{ label: 'Shop', routerLink: '/shop' }])
    })

    it('given a breadcrumb function that returns a number, when the service is created, then the route is left out', async () => {
      const breadcrumbFn = (_data: Data, params: ParamMap) => Number(params.get('id'))

      const service = await createBreadcrumbService({
        routes: [
          shopRoute({ productName: 'Shop' }, [
            { path: ':id', component: PageComponent, data: { breadcrumb: 'Order', breadcrumbFn } },
          ]),
        ],
        url: '/shop/42',
      })

      expect(service.generatedItemsSource.value).toEqual([{ label: 'Shop', routerLink: '/shop' }])
    })

    it('given a route without breadcrumb data between product and page, when the service is created, then it is left out and the page keeps its full link', async () => {
      const unnamedRoute: Route = { path: 'sales', component: PageComponent, children: [ORDERS_PAGE] }

      const service = await createBreadcrumbService({
        routes: [shopRoute({ productName: 'Shop' }, [unnamedRoute])],
        url: '/shop/sales/orders',
      })

      expect(service.generatedItemsSource.value).toEqual([
        { label: 'Shop', routerLink: '/shop' },
        { label: 'Orders', routerLink: '/shop/sales/orders' },
      ])
    })

    it('given a page with an empty-path child route that inherits its data, when the service is created, then the page is listed once', async () => {
      const service = await createBreadcrumbService({
        routes: [
          shopRoute({ productName: 'Shop' }, [{ ...ORDERS_PAGE, children: [{ path: '', component: PageComponent }] }]),
        ],
        url: '/shop/orders',
      })

      expect(service.generatedItemsSource.value).toEqual([
        { label: 'Shop', routerLink: '/shop' },
        { label: 'Orders', routerLink: '/shop/orders' },
      ])
    })

    it('given routes without product and breadcrumb data, when the service is created, then no breadcrumb is listed', async () => {
      const service = await createBreadcrumbService({
        routes: [{ path: 'plain', component: PageComponent }],
        url: '/plain',
      })

      expect(service.generatedItemsSource.value).toEqual([])
    })
  })

  describe('navigation', () => {
    const routes: Route[] = [
      ORDERS_PAGE,
      { path: 'customers', component: PageComponent, data: { breadcrumb: 'Customers' } },
      { path: 'locked', component: PageComponent, data: { breadcrumb: 'Locked' }, canActivate: [() => false] },
      { path: 'shop', component: PageComponent, data: { mfeInfo: { baseHref: '/shop' } } },
    ]

    it('given the breadcrumbs of a page, when a navigation to another page ends, then the breadcrumbs of the new page are generated once', async () => {
      const generated = recordGeneratedItems(await createBreadcrumbService({ routes, url: '/orders' }))

      await TestBed.inject(Router).navigateByUrl('/customers')

      expect(generated).toEqual([
        [{ label: 'Orders', routerLink: '/orders' }],
        [{ label: 'Customers', routerLink: '/customers' }],
      ])
    })

    it('given the breadcrumbs of a page, when a navigation starts but is cancelled, then no breadcrumbs are generated again', async () => {
      const generated = recordGeneratedItems(await createBreadcrumbService({ routes, url: '/orders' }))

      await TestBed.inject(Router).navigateByUrl('/locked')

      expect(generated).toEqual([[{ label: 'Orders', routerLink: '/orders' }]])
    })

    it('given a product page without any breadcrumb, when a navigation to a page with a breadcrumb ends, then the page is listed', async () => {
      const service = await createBreadcrumbService({ routes, url: '/shop' })

      await TestBed.inject(Router).navigateByUrl('/orders')

      expect(service.generatedItemsSource.value).toEqual([{ label: 'Orders', routerLink: '/orders' }])
    })
  })
})
