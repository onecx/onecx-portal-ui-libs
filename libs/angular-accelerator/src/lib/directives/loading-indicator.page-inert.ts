import { Renderer2 } from '@angular/core'

/**
 * The CDK live-announcer region carries `aria-live` and the CDK puts dialogs and toasts into its
 * overlay container. Neither may be inerted: `inert` removes descendants from the accessibility tree
 * and from keyboard access, which would silence the status announcement and make an open dialog
 * unusable.
 */
const KEPT_PAGE_NODES = '.cdk-live-announcer-element, .cdk-overlay-container, [aria-live]'

/**
 * Makes the page around the host unreachable while a full-page overlay covers the viewport.
 *
 * At every level from the host up to `document.body` the host's *siblings* are inerted, so the
 * host's own ancestor chain - the app root, or the shell root in a micro-frontend - keeps the host,
 * the overlay it renders and the `aria-live` announcement in the accessibility tree. Inerting an
 * ancestor would hide all of those from assistive technology.
 *
 * A node that already carries `inert` is skipped, because another modal or a second full-page
 * indicator may still need it blocked; only the nodes this instance set are removed again.
 */
export class LoadingIndicatorPageInert {
  private inerted: HTMLElement[] = []

  constructor(private readonly renderer: Renderer2) {}

  apply(host: HTMLElement) {
    if (this.inerted.length) {
      return
    }
    for (const node of this.siblingsToBlock(host)) {
      this.inert(node)
    }
  }

  clear() {
    for (const node of this.inerted) {
      this.renderer.removeAttribute(node, 'inert')
    }
    this.inerted = []
  }

  private siblingsToBlock(host: HTMLElement): HTMLElement[] {
    const siblings: HTMLElement[] = []
    for (const container of this.containersOf(host)) {
      siblings.push(...this.blockableChildrenOf(container, host))
    }
    return siblings
  }

  /** The host's ancestors including `document.body`; the body itself is never inerted. */
  private containersOf(host: HTMLElement): HTMLElement[] {
    const containers: HTMLElement[] = []
    for (let node = host.parentElement; node; node = node.parentElement) {
      containers.push(node)
    }
    return containers
  }

  /**
   * The siblings worth blocking. `!node.contains(host)` is what keeps the host's own ancestors out,
   * `document.body` among them, so inerting the body - which would hide the host and the live region
   * with it - is excluded here rather than again below.
   */
  private blockableChildrenOf(container: HTMLElement, host: HTMLElement): HTMLElement[] {
    return Array.from(container.children).filter(
      (node): node is HTMLElement => !node.contains(host) && node instanceof HTMLElement && this.isInertable(node)
    )
  }

  private inert(node: HTMLElement) {
    this.renderer.setAttribute(node, 'inert', '')
    this.inerted.push(node)
  }

  private isInertable(node: HTMLElement) {
    return !node.hasAttribute('inert') && !node.matches(KEPT_PAGE_NODES)
  }
}
