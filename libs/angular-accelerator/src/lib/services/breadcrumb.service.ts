import { Injectable, OnDestroy, inject } from '@angular/core'
import { ActivatedRouteSnapshot, Data, NavigationEnd, ParamMap, Router } from '@angular/router'
import { UntilDestroy, untilDestroyed } from '@ngneat/until-destroy'
import { TranslateService } from '@ngx-translate/core'
import { Topic } from '@onecx/accelerator'
import { MenuItem } from '@openng/optimus-ui/api'
import { BehaviorSubject, Subject, catchError, filter, map, merge, Observable, of, switchMap, take } from 'rxjs'
import { BreadCrumbMenuItem } from '../model/breadcrumb-menu-item.model'

interface ManualBreadcrumbs {
  menuItems: MenuItem[]
}

/** A breadcrumb generated from the router state. Its label is never empty. */
interface GeneratedBreadcrumb {
  label: string
  routerLink: string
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
  private readonly translateService = inject(TranslateService)

  // Always regenerate from the router's current root snapshot so the initial crumb set and every
  // regeneration (navigation, language change, merged translations) walk the same route tree. Reading the
  // injected ActivatedRoute instead would anchor the service to the route it was created under: for a
  // service provided in a lazy or nested route, a language change firing before the first NavigationEnd
  // could then emit a different crumb set than the one first shown.
  private get currentRootSnapshot() {
    return this.router.routerState.snapshot.root
  }

  private _itemSource$: ManualBreadcrumbsTopic | undefined
  private get itemsSource$() {
    this._itemSource$ ??= new ManualBreadcrumbsTopic()
    return this._itemSource$
  }
  generatedItemsSource = new BehaviorSubject<MenuItem[]>([])

  _itemsHandler: Observable<MenuItem[]> | undefined
  get itemsHandler() {
    this._itemsHandler ??= this.itemsSource$.pipe(map((manualBreadcrumbs) => manualBreadcrumbs.menuItems))
    return this._itemsHandler
  }

  private readonly pendingBreadcrumbs$ = new Subject<GeneratedBreadcrumb[]>()

  constructor() {
    // switchMap drops results of outdated navigations while translations are still loading
    this.pendingBreadcrumbs$
      .pipe(
        untilDestroyed(this),
        switchMap((breadcrumbs) => this.translateLabels(breadcrumbs))
      )
      .subscribe((breadcrumbs) => this.generatedItemsSource.next(breadcrumbs))
    this.generateBreadcrumbs(this.currentRootSnapshot)
    this.router.events
      .pipe(
        untilDestroyed(this),
        filter((e) => e instanceof NavigationEnd)
      )
      .subscribe(() => {
        this.generateBreadcrumbs(this.currentRootSnapshot)
      })
    // translations may be loaded or merged after the route was resolved
    merge(this.translateService.onLangChange, this.translateService.onTranslationChange)
      .pipe(untilDestroyed(this))
      .subscribe(() => {
        this.generateBreadcrumbs(this.currentRootSnapshot)
      })
  }

  ngOnDestroy(): void {
    this._itemSource$?.destroy()
  }

  private generateBreadcrumbs(route: ActivatedRouteSnapshot | null) {
    if (route?.data['mfeInfo']) {
      const breadcrumbs: GeneratedBreadcrumb[] = []
      const mfeInfo = route.data['mfeInfo']
      const productLabel = this.toLabel(mfeInfo.displayName || mfeInfo.productName)
      if (productLabel) {
        breadcrumbs.push({ label: productLabel, routerLink: route.data['mfeInfo'].baseHref })
      }
      // The base href starts with a slash, so its parts contain the empty string. This way the empty last
      // segment of a URL that ends with a slash counts as a part of the base href, not as a segment outside it.
      const baseUrl: string[] = (route.data['mfeInfo'].baseHref as string).split('/')
      const parentUrl: string[] = route.url.map((url) => url.path)
      const isUsingMatcher = !parentUrl.every((item) => baseUrl.includes(item))
      if (isUsingMatcher) {
        this.createBreadcrumb(route, parentUrl, breadcrumbs)
      }
      this.addBreadcrumb(route.firstChild, parentUrl, breadcrumbs)
      this.pendingBreadcrumbs$.next(breadcrumbs)
    } else if (route?.data['breadcrumb']) {
      const breadcrumbs: GeneratedBreadcrumb[] = []
      this.addBreadcrumb(route, [], breadcrumbs)
      this.pendingBreadcrumbs$.next(breadcrumbs)
    } else if (route) {
      this.generateBreadcrumbs(route.firstChild)
    }
  }

  private addBreadcrumb(route: ActivatedRouteSnapshot | null, parentUrl: string[], breadcrumbs: GeneratedBreadcrumb[]) {
    if (route?.url) {
      const routeUrl = parentUrl.concat(route.url.map((url) => url.path))
      if (route.routeConfig?.path) {
        this.createBreadcrumb(route, routeUrl, breadcrumbs)
      }

      this.addBreadcrumb(route.firstChild, routeUrl, breadcrumbs)
    }
  }

  private createBreadcrumb(route: ActivatedRouteSnapshot, routeUrl: string[], breadcrumbs: GeneratedBreadcrumb[]) {
    // A crumb with no resolvable name (no breadcrumb data, or a label that resolves to empty or a non-string) is
    // left out rather than rendered as a link with no text and no accessible name (WCAG 4.1.2)
    if (route.data['breadcrumb']) {
      const label = this.toLabel(this.getLabel(route.data, route.paramMap))
      if (label) {
        breadcrumbs.push({
          label,
          routerLink: '/' + routeUrl.join('/'),
        })
      }
    }
  }

  private toLabel(label: unknown): string | undefined {
    return typeof label === 'string' && label ? label : undefined
  }

  private translateLabels(breadcrumbs: GeneratedBreadcrumb[]): Observable<GeneratedBreadcrumb[]> {
    if (!breadcrumbs.length) return of(breadcrumbs)
    return this.translateService.get(breadcrumbs.map((b) => b.label)).pipe(
      take(1),
      map((translations: Record<string, unknown>) =>
        breadcrumbs.map((b) => {
          const translated = translations[b.label]
          return { ...b, label: typeof translated === 'string' ? translated : b.label }
        })
      ),
      // A failing translation load (e.g. the language file errors over HTTP) must not reach the outer
      // subscription, which has no error handler: the error would terminate it and generatedItemsSource
      // would stop updating for the life of the service, including after later navigations or language
      // changes. Fall back to the untranslated crumbs so the stream survives.
      catchError(() => of(breadcrumbs))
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
    const translationKeys = [...items.map((i) => i.labelKey), ...items.map((i) => i.titleKey)].filter(
      (key): key is string => !!key
    )
    if (translationKeys.length) {
      this.translateService.get(translationKeys).subscribe((translations: Record<string, string>) => {
        const translated = (key = '') => translations[key]
        this.itemsSource$.publish({
          menuItems: items.map((i) => ({ ...i, label: translated(i.labelKey), title: translated(i.titleKey) })),
        })
      })
    } else {
      this.itemsSource$.publish({
        menuItems: items,
      })
    }
  }
}
