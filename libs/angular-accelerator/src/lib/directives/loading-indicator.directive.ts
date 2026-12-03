import { LiveAnnouncer } from '@angular/cdk/a11y'
import {
  DestroyRef,
  Directive,
  ElementRef,
  Renderer2,
  ViewContainerRef,
  effect,
  inject,
  input,
  untracked,
} from '@angular/core'
import { TranslateService } from '@ngx-translate/core'
import { firstValueFrom } from 'rxjs'
import { LoadingIndicatorComponent } from '../components/loading-indicator/loading-indicator.component'
import { createLogger } from '../utils/logger.utils'

@Directive({
  selector: '[ocxLoadingIndicator]',
  standalone: false,
})
export class LoadingIndicatorDirective {
  private readonly viewContainerRef = inject(ViewContainerRef)
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef)
  private readonly renderer = inject(Renderer2)
  private readonly liveAnnouncer = inject(LiveAnnouncer)
  private readonly translate = inject(TranslateService)
  private readonly logger = createLogger('LoadingIndicatorDirective')

  ocxLoadingIndicator = input<boolean>(false)
  overlayFullPage = input<boolean>(false)
  isLoaderSmall = input<boolean>(false)

  private loaderElement: HTMLDivElement | undefined
  private loading = false
  private previousFocus: HTMLElement | undefined
  private destroyed = false
  // announcements are chained so that "finished" is never announced before "started"
  private announcements: Promise<void> = Promise.resolve()
  // top-level page elements inerted in full-page mode, so we can clear exactly those on end/destroy
  private pageInerted: HTMLElement[] = []

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true
      // If we're destroyed while loading, the full-page inert is on OTHER elements that outlive the
      // host view, so it must be cleared here or the whole page would stay inert (e.g. after a
      // navigation away). The host's own inert/aria-busy go away with the removed view.
      this.clearPageInert()
    })
    effect(() => {
      const loading = this.ocxLoadingIndicator()
      const fullPage = this.overlayFullPage()
      const small = this.isLoaderSmall()
      untracked(() => this.update(loading, fullPage, small))
    })
  }

  private update(loading: boolean, fullPage: boolean, small: boolean) {
    this.removeOverlay()
    if (loading) {
      this.renderOverlay(fullPage, small)
    }
    if (loading === this.loading) {
      return
    }
    this.loading = loading
    if (loading) {
      this.startLoading(fullPage)
    } else {
      this.endLoading()
    }
  }

  private renderOverlay(fullPage: boolean, small: boolean) {
    if (fullPage) {
      this.viewContainerRef.createComponent(LoadingIndicatorComponent)
      return
    }
    const host = this.el.nativeElement
    this.renderer.addClass(host, 'element-overlay')
    const loaderElement: HTMLDivElement = this.renderer.createElement('div')
    loaderElement.className = small ? 'loader loader-small' : 'loader'
    this.renderer.setAttribute(loaderElement, 'aria-hidden', 'true')
    this.renderer.appendChild(host, loaderElement)
    this.loaderElement = loaderElement
  }

  private removeOverlay() {
    this.viewContainerRef.clear()
    this.renderer.removeClass(this.el.nativeElement, 'element-overlay')
    this.loaderElement?.remove()
    this.loaderElement = undefined
  }

  private startLoading(fullPage: boolean) {
    const host = this.el.nativeElement
    const active = document.activeElement
    this.previousFocus = active instanceof HTMLElement && host.contains(active) ? active : undefined
    this.renderer.setAttribute(host, 'aria-busy', 'true')
    this.renderer.setAttribute(host, 'inert', '')
    if (fullPage) {
      this.inertPageExcept(host)
    }
    this.announce('OCX_LOADING_INDICATOR.LOADING_STARTED')
  }

  private endLoading() {
    const host = this.el.nativeElement
    this.renderer.removeAttribute(host, 'inert')
    this.renderer.removeAttribute(host, 'aria-busy')
    this.clearPageInert()
    this.restoreFocus()
    this.announce('OCX_LOADING_INDICATOR.LOADING_FINISHED')
  }

  /**
   * Full-page mode: the overlay covers the entire viewport, but `inert` on the host element alone
   * only blocks focus inside that (small) host — the rest of the page, visually behind the overlay,
   * stays keyboard/AT-reachable. So the top-level elements of the page are made inert too. The CDK
   * live-announcer region and the host are excluded: `inert` on an ancestor hides *descendants* from
   * assistive tech, so inerting `body` would silence the announcement that is the whole point of the
   * indicator, and the host must stay as it already carries its own `inert`.
   */
  private inertPageExcept(host: HTMLElement) {
    const liveRegion = document.querySelector<HTMLElement>('.cdk-live-announcer-element')
    const targets: HTMLElement[] = []
    for (const node of Array.from(document.body.children)) {
      if (node instanceof HTMLElement && node !== host && node !== liveRegion) {
        targets.push(node)
        this.renderer.setAttribute(node, 'inert', '')
      }
    }
    this.pageInerted = targets
  }

  private clearPageInert() {
    for (const node of this.pageInerted) {
      this.renderer.removeAttribute(node, 'inert')
    }
    this.pageInerted = []
  }

  private restoreFocus() {
    const previousFocus = this.previousFocus
    this.previousFocus = undefined
    if (!previousFocus) {
      return
    }
    const host = this.el.nativeElement
    const active = document.activeElement
    const focusMovedElsewhere = !!active && active !== document.body && !host.contains(active)
    if (focusMovedElsewhere) {
      return
    }
    if (previousFocus.isConnected && host.contains(previousFocus)) {
      previousFocus.focus()
      return
    }
    if (!host.hasAttribute('tabindex')) {
      this.renderer.setAttribute(host, 'tabindex', '-1')
    }
    host.focus()
  }

  private announce(key: string) {
    this.announcements = this.announcements
      .then(() => firstValueFrom(this.translate.get(key)))
      .then((text: string) => {
        if (!this.destroyed) {
          this.liveAnnouncer.announce(text, 'polite')
        }
      })
      .catch((error: unknown) => this.logger.warn('Failed to announce loading state', error))
  }
}
