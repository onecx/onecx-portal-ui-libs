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
import { LoadingIndicatorPageInert } from './loading-indicator.page-inert'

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
  private fullPage = false
  private previousFocus: HTMLElement | undefined
  private destroyed = false
  // announcements are chained so that "finished" is never announced before "started"
  private announcements: Promise<void> = Promise.resolve()
  private readonly pageInert: LoadingIndicatorPageInert

  constructor() {
    this.pageInert = new LoadingIndicatorPageInert(inject(Renderer2))
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true
      // If we're destroyed while loading, the full-page inert is on OTHER elements that outlive the
      // host view, so it must be cleared here or the whole page would stay inert (e.g. after a
      // navigation away). The host's own inert/aria-busy go away with the removed view.
      this.pageInert.clear()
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
    // A mode change while loading must re-sync the page inert, so this runs on every effect run
    if (this.loading) {
      if (fullPage) {
        this.blockPageAroundHost()
      } else {
        this.releasePageAroundHost()
      }
    }
    if (loading === this.loading) {
      return
    }
    this.loading = loading
    this.fullPage = fullPage
    if (loading) {
      this.startLoading()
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

  private startLoading() {
    const host = this.el.nativeElement
    this.previousFocus = this.rememberFocus(host)
    this.renderer.setAttribute(host, 'aria-busy', 'true')
    this.renderer.setAttribute(host, 'inert', '')
    if (this.fullPage) {
      this.blockPageAroundHost()
    }
    this.announce('OCX_LOADING_INDICATOR.LOADING_STARTED')
  }

  private endLoading() {
    const host = this.el.nativeElement
    this.renderer.removeAttribute(host, 'inert')
    this.renderer.removeAttribute(host, 'aria-busy')
    this.pageInert.clear()
    this.restoreFocus()
    this.announce('OCX_LOADING_INDICATOR.LOADING_FINISHED')
  }

  private blockPageAroundHost() {
    this.pageInert.apply(this.el.nativeElement)
  }

  private releasePageAroundHost() {
    this.pageInert.clear()
  }

  /**
   * In element mode only focus inside the host is blocked, so focus outside it is the user's and is
   * left alone. In full-page mode the whole page is inert, so focus anywhere in it is dropped to
   * `body` and has to be put back.
   */
  private rememberFocus(host: HTMLElement): HTMLElement | undefined {
    const active = document.activeElement
    if (!(active instanceof HTMLElement)) {
      return undefined
    }
    return host.contains(active) || this.fullPage ? active : undefined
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
    if (previousFocus.isConnected && (host.contains(previousFocus) || this.fullPage)) {
      previousFocus.focus()
      return
    }
    this.focusHost(host)
  }

  private focusHost(host: HTMLElement) {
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
