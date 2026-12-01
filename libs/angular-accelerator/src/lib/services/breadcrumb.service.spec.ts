import { TestBed } from '@angular/core/testing'
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router'
import { TranslateService } from '@ngx-translate/core'
import { Subject, throwError } from 'rxjs'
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
          en: { PRODUCT: 'Product', PAGE: 'Page', GROUP: { CHILD: 'Child' } },
          de: { PRODUCT: 'Produkt', PAGE: 'Seite' },
        }),
        { provide: ActivatedRoute, useValue: { snapshot: root } },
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

  it('regenerates on navigation', () => {
    setup(snapshot({ breadcrumb: 'PAGE' }, ['page']))
    currentRoot = snapshot({ breadcrumb: 'PRODUCT' }, ['other'])
    events.next(new NavigationEnd(1, '/other', '/other'))

    expect(service.generatedItemsSource.value.map((i) => i.label)).toEqual(['Product'])
  })

  it('leaves the breadcrumbFn result untranslated even when it matches a key', () => {
    // breadcrumbFn computes a dynamic label (e.g. an entity name from route params). It must not be used
    // as a translation key, so even a collision with a real key ('PAGE') leaves the value untouched.
    setup(snapshot({ breadcrumb: 'PAGE', breadcrumbFn: () => 'PAGE' }, ['page']))

    expect(service.generatedItemsSource.value.map((i) => i.label)).toEqual(['PAGE'])
  })

  it('only requests static route-data labels as translation keys', () => {
    // The product and the plain 'PAGE' crumb are static route-data labels; the breadcrumbFn crumb resolves
    // to the dynamic name 'Acme Corp' (e.g. an entity name from route params).
    setup(
      snapshot(
        { mfeInfo: { productName: 'PRODUCT', baseHref: '/prod' } },
        ['prod'],
        snapshot(
          { breadcrumb: 'PAGE' },
          ['page'],
          snapshot({ breadcrumb: 'x', breadcrumbFn: () => 'Acme Corp' }, ['entity/:id'])
        )
      )
    )

    expect(service.generatedItemsSource.value.map((i) => i.label)).toEqual(['Product', 'Page', 'Acme Corp'])
    // The dynamic breadcrumbFn result ('Acme Corp') must never be sent to translateService.get, where it
    // could collide with a real key or trigger missing-translation handling.
    const getSpy = jest.spyOn(translate, 'get')
    events.next(new NavigationEnd(1, '/prod/page/entity/1', '/prod/page/entity/1'))

    const requestedKeys = getSpy.mock.calls.map((call) => call[0]).flat()
    expect(requestedKeys).toEqual(['PRODUCT', 'PAGE'])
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
        { provide: ActivatedRoute, useValue: { snapshot: root } },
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
})
