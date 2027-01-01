import { attachPrimeReactScoper } from './index'
import type { PrimeReactScoperOptions } from './types'

export const APP_ID = 'product|app'
export const PRODUCT = 'product'
export const THEME_ID = 'product|product'

const disposers: (() => void)[] = []

export function attach(options: Partial<PrimeReactScoperOptions> = {}): () => void {
  const dispose = attachPrimeReactScoper({
    id: APP_ID,
    productName: PRODUCT,
    scopeRootSelector: '.root',
    ...options,
  })
  disposers.push(dispose)
  return dispose
}

export function resetScopers(): void {
  disposers.splice(0).forEach((dispose) => dispose())
  document.head.innerHTML = ''
  vi.restoreAllMocks()
}

export function addStyle(attributes: Record<string, string>, css: string): HTMLStyleElement {
  const style = document.createElement('style')
  Object.entries(attributes).forEach(([name, value]) => style.setAttribute(name, value))
  style.textContent = css
  document.head.appendChild(style)
  return style
}

export function addPrimeStyle(styleId: string, css: string): HTMLStyleElement {
  return addStyle({ 'data-primereact-style-id': styleId }, css)
}

export function appCss(id = APP_ID, name = 'app'): string {
  return document.querySelector(`style[data-${name}-primereact-style="${id}"]`)?.textContent ?? ''
}

export const banner = (styleId: string, id = APP_ID) => `/* ==== app:${id} | primereact:${styleId} ==== */\n`

export const scoped = (css: string) => `@scope(.root) to ([data-style-isolation]){\n${css}\n}\n`

/** Lets the mutation observers of all attached scopers run. */
export function flushMutations(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0))
}
