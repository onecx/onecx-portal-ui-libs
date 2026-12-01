import { Injectable, OnDestroy, inject } from '@angular/core'
import { ActivatedRoute, ActivatedRouteSnapshot, Data, NavigationEnd, ParamMap, Router } from '@angular/router'
import { UntilDestroy, untilDestroyed } from '@ngneat/until-destroy'
import { TranslateService } from '@ngx-translate/core'
import { Topic } from '@onecx/accelerator'
import { MenuItem } from '@openng/optimus-ui/api'
import { BehaviorSubject, Subject, catchError, filter, map, merge, Observable, of, switchMap, take } from 'rxjs'
import { BreadCrumbMenuItem } from '../model/breadcrumb-menu-item.model'

interface ManualBreadcrumbs {
  menuItems: MenuItem[]
}

// A crumb being built up before it is published. staticLabel marks labels that come from the static
// route data (the 'breadcrumb' string, the mfeInfo product name) and are safe to use as translation
// keys. Dynamically computed labels (breadcrumbFn results, e.g. an entity name from route params) are
// not marked and are never passed to the translation service (see translateLabels).
interface BreadcrumbItem extends MenuItem {
  staticLabel?: boolean
}

// This topic is defined here and not in integration-interface, because
// it is not used as framework independent integration but for improving
// angular specific things
class ManualBreadcrumbsTopic extends Topic<ManualBreadcrumbs> {
  constructor() {
    super('manualBreadcrumbs', 1)
  }
}

@Injectable({ providedIn: 'any' })
@UntilDestroy()
export class BreadcrumbService implements OnDestroy {
  private readonly router = inject(Router)
  private readonly activeRoute = inject(ActivatedRoute)
  private readonly translateService = inject(TranslateService)

  private _itemSource$: ManualBreadcrumbsTopic | undefined
  private get itemsSource$() {
    this._itemSource$ ??= new ManualBreadcrumbsTopic()
    return this._itemSource$
  }
  private set itemsSource$(source: ManualBreadcrumbsTopic) {
    this._itemSource$ = source
  }
  generatedItemsSource = new BehaviorSubject<MenuItem[]>([])

  _itemsHandler: Observable<MenuItem[]> | undefined
  get itemsHandler() {
    this._itemsHandler ??= this.itemsSource$.pipe(map((manualBreadcrumbs) => manualBreadcrumbs.menuItems))
    return this._itemsHandler
  }

  private readonly pendingBreadcrumbs$ = new Subject<BreadcrumbItem[]>()

  constructor() {
    // switchMap drops results of outdated navigations while translations are still loading
    this.pendingBreadcrumbs$
      .pipe(
        untilDestroyed(this),
        switchMap((breadcrumbs) => this.translateLabels(breadcrumbs))
      )
      .subscribe((breadcrumbs) => this.generatedItemsSource.next(breadcrumbs))
    this.generateBreadcrumbs(this.activeRoute.snapshot)
    this.router.events
      .pipe(
        untilDestroyed(this),
        filter((e) => e instanceof NavigationEnd)
      )
      .subscribe(() => {
        this.generateBreadcrumbs(this.router.routerState.snapshot.root)
      })
    // translations may be loaded or merged after the route was resolved
    merge(this.translateService.onLangChange, this.translateService.onTranslationChange)
      .pipe(untilDestroyed(this))
      .subscribe(() => {
        this.generateBreadcrumbs(this.router.routerState.snapshot.root)
      })
  }

  ngOnDestroy(): void {
    this._itemSource$?.destroy()
  }

  private generateBreadcrumbs(route: ActivatedRouteSnapshot | null) {
    if (route?.data['mfeInfo']) {
      const breadcrumbs: BreadcrumbItem[] = []
      const productLabel = this.toLabel(route.data['mfeInfo'].productName)
      if (productLabel) {
        breadcrumbs.push({ label: productLabel, routerLink: route.data['mfeInfo'].baseHref, staticLabel: true })
      }
      const baseUrl: string[] = (route.data['mfeInfo'].baseHref as string).split('/').filter((value) => value)
      const parentUrl: string[] = route.url.map((url) => url.path)
      const isUsingMatcher = !parentUrl.every((item) => baseUrl.includes(item))
      if (isUsingMatcher) {
        this.createBreadcrumb(route, parentUrl, breadcrumbs)
      }
      this.addBreadcrumb(route.firstChild, parentUrl, breadcrumbs)
      this.pendingBreadcrumbs$.next(breadcrumbs)
    } else if (route?.data['breadcrumb']) {
      const breadcrumbs: BreadcrumbItem[] = []
      this.addBreadcrumb(route, [], breadcrumbs)
      this.pendingBreadcrumbs$.next(breadcrumbs)
    } else if (route) {
      this.generateBreadcrumbs(route.firstChild)
    }
  }

  private addBreadcrumb(route: ActivatedRouteSnapshot | null, parentUrl: string[], breadcrumbs: BreadcrumbItem[]) {
    if (route?.url) {
      const routeUrl = parentUrl.concat(route.url.map((url) => url.path))
      if (route.routeConfig?.path) {
        this.createBreadcrumb(route, routeUrl, breadcrumbs)
      }

      this.addBreadcrumb(route.firstChild, routeUrl, breadcrumbs)
    }
  }

  private createBreadcrumb(route: ActivatedRouteSnapshot, routeUrl: string[], breadcrumbs: BreadcrumbItem[]) {
    // A crumb with no resolvable name (no breadcrumb data, or a label that resolves to empty or a non-string) is
    // left out rather than rendered as a link with no text and no accessible name (WCAG 4.1.2)
    if (route.data['breadcrumb']) {
      const label = this.toLabel(this.getLabel(route.data, route.paramMap))
      if (label) {
        breadcrumbs.push({
          label,
          routerLink: '/' + routeUrl.join('/'),
          // Only the static data string is a translation key. When breadcrumbFn computes the label the
          // displayed text is dynamic and is not translated (see translateLabels).
          staticLabel: !route.data['breadcrumbFn'],
        })
      }
    }
  }

  private toLabel(label: unknown): string | undefined {
    return typeof label === 'string' && label ? label : undefined
  }

  private translateLabels(breadcrumbs: BreadcrumbItem[]): Observable<MenuItem[]> {
    // Only the static route-data labels are used as translation keys. Dynamic labels (breadcrumbFn
    // results, e.g. an entity name from route params) are left untouched: a dynamic value can collide
    // with a real key or trip the missing-translation handler.
    const keys = breadcrumbs.filter((b) => b.staticLabel).map((b) => b.label).filter((l): l is string => !!l)
    const strip = (item: BreadcrumbItem): MenuItem => {
      const { staticLabel, ...menuItem } = item
      void staticLabel
      return menuItem
    }
    const untranslated = breadcrumbs.map(strip)
    if (!keys.length) return of(untranslated)
    return this.translateService.get(keys).pipe(
      take(1),
      map((translations: Record<string, unknown>) =>
        breadcrumbs.map((b) => {
          const translated = b.staticLabel && b.label ? translations[b.label] : undefined
          return strip({ ...b, label: typeof translated === 'string' ? translated : b.label })
        })
      ),
      // A failing translation load (e.g. the language file errors over HTTP) must not reach the outer
      // subscription, which has no error handler: the error would terminate it and generatedItemsSource
      // would stop updating for the life of the service, including after later navigations or language
      // changes. Fall back to the untranslated crumbs so the stream survives.
      catchError(() => of(untranslated))
    )
  }

  private getLabel(data: Data, params: ParamMap) {
    if (typeof data['breadcrumbFn'] === 'function') {
      return data['breadcrumbFn'](data, params)
    }
    return data['breadcrumb']
  }

  /**
   * Sets manual breadcrumb items. The last item should target the current route:
   * aria-current="page" is only set on a routerLink crumb whose routerLink matches the current URL.
   */
  setItems(items: BreadCrumbMenuItem[]) {
    const translationKeys = [
      ...items.map((i) => i.labelKey ?? '').filter((l) => !!l),
      ...items.map((i) => i.titleKey ?? '').filter((l) => !!l),
    ]
    if (translationKeys.length) {
      this.translateService.get(translationKeys).subscribe((translations: any) => {
        this.itemsSource$.publish({
          menuItems: items.map((i) => ({
            ...i,
            label: translations[i.labelKey ?? ''],
            title: translations[i.titleKey ?? ''],
          })),
        })
      })
    } else {
      this.itemsSource$.publish({
        menuItems: items,
      })
    }
  }
}
