import { TestBed } from '@angular/core/testing'
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router'
import { TranslateService } from '@ngx-translate/core'
import { Subject, firstValueFrom, of, throwError } from 'rxjs'
import { BreadcrumbService } from './breadcrumb.service'
import { provideTranslateTestingService } from '../../../testing'

function snapshot(data: any, url: string[], child?: any) {
  return {
    data,
    url: url.map((path) => ({ path })),
    routeConfig: { path: url.join('/') },
    paramMap: { get: () => null },
    firstChild: child ?? null,
  } as any
}

describe('BreadcrumbService', () => {
  let events: Subject<any>
  let currentRoot: any
  let service: BreadcrumbService
  let translate: TranslateService

  function setup(root: any) {
    currentRoot = root
    events = new Subject<any>()
    TestBed.configureTestingModule({
      providers: [
        provideTranslateTestingService({
          en: {
            PRODUCT: 'Product',
            PAGE: 'Page',
            MATCHED: 'Matched',
            GROUP: { CHILD: 'Child' },
            MLBL: 'Menu label',
            MTTL: 'Menu title',
          },
          de: { PRODUCT: 'Produkt', PAGE: 'Seite' },
        }),
        {
          provide: Router,
          useValue: {
            events,
            routerState: {
              get snapshot() {
                return { root: currentRoot }
              },
            },
          },
        },
      ],
    })
    translate = TestBed.inject(TranslateService)
    translate.use('en')
    service = TestBed.inject(BreadcrumbService)
  }

  it('translates labels, skips crumbs without a name and never emits NA', () => {
    const page = snapshot({ breadcrumb: 'PAGE' }, ['page'])
    const unnamed = snapshot({}, ['unnamed'], page)
    setup(snapshot({ mfeInfo: { productName: 'PRODUCT', baseHref: '/prod' } }, ['prod'], unnamed))

    expect(service.generatedItemsSource.value.map((i) => i.label)).toEqual(['Product', 'Page'])
  })

  it('updates labels on language change', () => {
    setup(
      snapshot(
        { mfeInfo: { productName: 'PRODUCT', baseHref: '/prod' } },
        ['prod'],
        snapshot({ breadcrumb: 'PAGE' }, ['page'])
      )
    )

    translate.use('de')

    expect(service.generatedItemsSource.value.map((i) => i.label)).toEqual(['Produkt', 'Seite'])
  })

  it('keeps the full trail from the router root when a language change fires before any navigation', () => {
    // The service may be created under a lazy/nested route (ActivatedRoute = the 'page' route) while the
    // router's current route is the full tree. It must generate the initial crumb set from the router's
    // root, so a language change before the first NavigationEnd does not collapse the trail to the route
    // the service was instantiated under.
    const route = snapshot({ breadcrumb: 'PAGE' }, ['page'])
    const root = snapshot({ mfeInfo: { productName: 'PRODUCT', baseHref: '/prod' } }, ['prod'], route)
    TestBed.configureTestingModule({
      providers: [
        provideTranslateTestingService({
          en: { PRODUCT: 'Product', PAGE: 'Page' },
          de: { PRODUCT: 'Produkt', PAGE: 'Seite' },
        }),
        { provide: ActivatedRoute, useValue: { snapshot: route } },
        {
          provide: Router,
          useValue: {
            events: new Subject<any>(),
            routerState: {
              get snapshot() {
                return { root }
              },
            },
          },
        },
      ],
    })
    const t = TestBed.inject(TranslateService)
    t.use('en')
    const svc = TestBed.inject(BreadcrumbService)

    const before = svc.generatedItemsSource.value.map((i) => i.label)
    t.use('de')
    const after = svc.generatedItemsSource.value.map((i) => i.label)

    expect(before).toEqual(['Product', 'Page'])
    expect(after).toEqual(['Produkt', 'Seite'])
  })

  it('regenerates on navigation', () => {
    setup(snapshot({ breadcrumb: 'PAGE' }, ['page']))
    currentRoot = snapshot({ breadcrumb: 'PRODUCT' }, ['other'])
    events.next(new NavigationEnd(1, '/other', '/other'))

    expect(service.generatedItemsSource.value.map((i) => i.label)).toEqual(['Product'])
  })

  it('uses breadcrumbFn and translates its result', () => {
    setup(snapshot({ breadcrumb: 'x', breadcrumbFn: () => 'PAGE' }, ['page']))

    expect(service.generatedItemsSource.value.map((i) => i.label)).toEqual(['Page'])
  })

  it('keeps the label when no translation exists', () => {
    setup(snapshot({ breadcrumb: 'Plain label' }, ['page']))

    expect(service.generatedItemsSource.value.map((i) => i.label)).toEqual(['Plain label'])
  })

  it('re-translates when translations are merged after creation', () => {
    setup(snapshot({ breadcrumb: 'LATE' }, ['page']))
    expect(service.generatedItemsSource.value.map((i) => i.label)).toEqual(['LATE'])

    translate.setTranslation('en', { LATE: 'Loaded late' }, true)

    expect(service.generatedItemsSource.value.map((i) => i.label)).toEqual(['Loaded late'])
  })
  it('leaves out the product crumb when the product has no name', () => {
    setup(snapshot({ mfeInfo: { baseHref: '/prod' } }, ['prod'], snapshot({ breadcrumb: 'PAGE' }, ['page'])))

    expect(service.generatedItemsSource.value.map((i) => i.label)).toEqual(['Page'])
  })

  it('skips crumbs when breadcrumbFn returns an empty or non-string value', () => {
    setup(
      snapshot(
        { breadcrumb: 'x', breadcrumbFn: () => '' },
        ['page'],
        snapshot({ breadcrumb: 'x', breadcrumbFn: () => 42 }, ['sub'])
      )
    )

    expect(service.generatedItemsSource.value).toEqual([])
  })

  it('keeps the key when it resolves to a translation group instead of a string', () => {
    setup(snapshot({ breadcrumb: 'GROUP' }, ['page']))

    expect(service.generatedItemsSource.value.map((i) => i.label)).toEqual(['GROUP'])
  })

  it('skips unnamed crumbs next to translated ones', () => {
    setup(snapshot({ breadcrumb: 'x', breadcrumbFn: () => '' }, ['page'], snapshot({ breadcrumb: 'PAGE' }, ['sub'])))

    expect(service.generatedItemsSource.value.map((i) => i.label)).toEqual(['Page'])
  })

  it('falls back to untranslated labels when the translation load fails and keeps updating afterwards', () => {
    let root: any = snapshot(
      { mfeInfo: { productName: 'PRODUCT', baseHref: '/prod' } },
      ['prod'],
      snapshot({ breadcrumb: 'PAGE' }, ['page'])
    )
    const navEvents = new Subject<any>()
    TestBed.configureTestingModule({
      providers: [
        provideTranslateTestingService({ en: { PRODUCT: 'Product', PAGE: 'Page' } }),
        {
          provide: Router,
          useValue: {
            events: navEvents,
            routerState: {
              get snapshot() {
                return { root }
              },
            },
          },
        },
      ],
    })
    const t = TestBed.inject(TranslateService)
    t.use('en')
    // Simulate a failing translation load (e.g. the language file errors over HTTP). It must be set before
    // the service is created so the initial load is the one that fails.
    jest.spyOn(t, 'get').mockReturnValue(throwError(() => new Error('load failed')))
    const svc = TestBed.inject(BreadcrumbService)

    expect(svc.generatedItemsSource.value.map((i) => i.label)).toEqual(['PRODUCT', 'PAGE'])

    // The stream must still react to later navigations: the next load succeeds and translates again.
    jest.restoreAllMocks()
    root = snapshot({ breadcrumb: 'PAGE' }, ['page'])
    navEvents.next(new NavigationEnd(1, '/page', '/page'))

    expect(svc.generatedItemsSource.value.map((i) => i.label)).toEqual(['Page'])
  })

  it('does not build a breadcrumb from a null route', () => {
    setup(snapshot({ breadcrumb: 'PAGE' }, ['page']))
    ;(service as any).generateBreadcrumbs(null)

    // No crash and no change: the initial set is untouched.
    expect(service.generatedItemsSource.value.map((i) => i.label)).toEqual(['Page'])
  })

  it('follows matcher routes that do not repeat the product base href', () => {
    // A route resolved by a path matcher has its own segment; it is not part of the mfeInfo baseHref, so it
    // must still get a crumb (the isUsingMatcher branch).
    setup(
      snapshot(
        { mfeInfo: { productName: 'PRODUCT', baseHref: '/prod' }, breadcrumb: 'MATCHED' },
        ['match'],
        snapshot({ breadcrumb: 'PAGE' }, ['page'])
      )
    )

    expect(service.generatedItemsSource.value.map((i) => i.label)).toEqual(['Product', 'Matched', 'Page'])
  })

  it('reaches a breadcrumb nested beyond a nameless intermediate route', () => {
    // The root has no breadcrumb/mfeInfo data, so generateBreadcrumbs recurses into its children (the
    // pass-through branch) to find the one that has data.
    const intermediate = {
      data: {},
      url: [],
      routeConfig: null,
      paramMap: { get: () => null },
      firstChild: snapshot({ breadcrumb: 'PAGE' }, ['page']),
    }
    setup(intermediate)

    expect(service.generatedItemsSource.value.map((i) => i.label)).toEqual(['Page'])
  })

  it('emits no breadcrumb when the route tree resolves to no named crumb', () => {
    // No mfeInfo, no breadcrumb data anywhere, and a null firstChild: generateBreadcrumbs reaches its final
    // guard with no route and produces an empty crumb set.
    const empty = {
      data: {},
      url: [],
      routeConfig: null,
      paramMap: { get: () => null },
      firstChild: null,
    }
    setup(empty)

    expect(service.generatedItemsSource.value).toEqual([])
  })

  it('keeps the crumb for a route that has a url but no config path', () => {
    // addBreadcrumb walks children that have a url; when such a child has no routeConfig.path it must skip
    // creating its own crumb (the falsy routeConfig.path branch) but still descend.
    const page = snapshot({ breadcrumb: 'PAGE' }, ['page'])
    const nameless = { ...snapshot({}, ['seg']), routeConfig: null, firstChild: page }
    setup(snapshot({ mfeInfo: { productName: 'PRODUCT', baseHref: '/prod' } }, ['prod'], nameless))

    expect(service.generatedItemsSource.value.map((i) => i.label)).toEqual(['Product', 'Page'])
  })

  it('keeps a crumb label untouched when it is an empty string', () => {
    // One crumb has a real key (so translateLabels enters the get() path) and one has an empty label, which
    // must fall through to the untouched-label branch inside the mapping rather than being dropped.
    const labels = firstValueFrom(
      (service as any).translateLabels([
        { label: 'PAGE', routerLink: '/p' },
        { label: '', routerLink: '/x' },
      ])
    ).then((items: any[]) => items.map((i) => i.label))

    return expect(labels).resolves.toEqual(['Page', ''])
  })

  it('publishes translated manual breadcrumb items through the items handler', () => {
    setup(snapshot({ breadcrumb: 'PAGE' }, ['page']))

    // Reading itemsHandler creates (and caches) the topic observable; a second read returns the same one.
    const handler = service.itemsHandler
    expect(service.itemsHandler).toBe(handler)
    const topic: any = (service as any).itemsSource$
    const publishSpy = jest.spyOn(topic, 'publish')

    // Mixed items exercise every branch: keys present vs. absent, and the nullish-coalescing fallbacks.
    service.setItems([{ labelKey: 'MLBL', titleKey: 'MTTL', id: 'a' }, { id: 'b' }] as any)

    expect(publishSpy).toHaveBeenCalledWith({
      menuItems: [
        { labelKey: 'MLBL', titleKey: 'MTTL', id: 'a', label: 'Menu label', title: 'Menu title' },
        { id: 'b', label: undefined, title: undefined },
      ],
    })

    // No translation keys at all: the items are republished verbatim (the else branch).
    service.setItems([{ id: 'plain' } as any])
    expect(publishSpy).toHaveBeenLastCalledWith({ menuItems: [{ id: 'plain' }] })

    // The topic that was created must be torn down on destroy.
    service.ngOnDestroy()
  })

  it('maps the manual breadcrumb topic to its menu items in itemsHandler', () => {
    setup(snapshot({ breadcrumb: 'PAGE' }, ['page']))
    // Drive the itemsHandler pipeline without relying on the cross-tab BroadcastChannel round-trip: swap
    // the private topic for a source that emits a known envelope, then read the mapped menuItems.
    const emitted: any[] = [{ id: 'x' }]
    const stubSource: any = {
      pipe: (op: any) => of({ menuItems: emitted }).pipe(op),
      destroy: () => undefined,
    }
    ;(service as any).itemsSource$ = stubSource
    ;(service as any)._itemsHandler = undefined

    return expect(firstValueFrom(service.itemsHandler)).resolves.toEqual(emitted)
  })

  it('exposes the manual breadcrumb topic and accepts a replacement', () => {
    setup(snapshot({ breadcrumb: 'PAGE' }, ['page']))

    const created: any = (service as any).itemsSource$
    expect(created).toBeDefined()

    const stub: any = { publish: jest.fn(), destroy: jest.fn() }
    ;(service as any).itemsSource$ = stub
    expect((service as any).itemsSource$).toBe(stub)
  })

  it('no-ops destroy when no manual breadcrumb topic was ever created', () => {
    setup(snapshot({ breadcrumb: 'PAGE' }, ['page']))

    // itemsHandler is never read, so the topic is not instantiated; destroy must not throw.
    expect(() => service.ngOnDestroy()).not.toThrow()
  })

  it('labels the first crumb with the application display name', () => {
    setup(
      snapshot(
        { mfeInfo: { productName: 'onecx-technical-name', displayName: 'My Application', baseHref: '/prod' } },
        ['prod'],
        snapshot({ breadcrumb: 'PAGE' }, ['page'])
      )
    )

    expect(service.generatedItemsSource.value).toEqual([
      { label: 'My Application', routerLink: '/prod' },
      expect.objectContaining({ label: 'Page' }),
    ])
  })

  it('translates the display name', () => {
    setup(
      snapshot({ mfeInfo: { productName: 'onecx-technical-name', displayName: 'PRODUCT', baseHref: '/prod' } }, [
        'prod',
      ])
    )

    expect(service.generatedItemsSource.value.map((i) => i.label)).toEqual(['Product'])
  })

  it.each([
    ['empty', ''],
    ['undefined', undefined],
  ])('falls back to the product name when the display name is %s', (_, displayName) => {
    setup(snapshot({ mfeInfo: { productName: 'PRODUCT', displayName, baseHref: '/prod' } }, ['prod']))

    expect(service.generatedItemsSource.value.map((i) => i.label)).toEqual(['Product'])
  })
})
