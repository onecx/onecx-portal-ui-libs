let counter = 0
const injected: Element[] = []

/** @returns a product ID no other test used, so the proxy cache starts empty. */
export function nextProductId(): string {
  counter++
  return `test-product-${counter}|test-product-${counter}`
}

/** @returns a new style element that is removed after the test. */
export function styleElement(): HTMLStyleElement {
  return tracked(document.createElement('style'))
}

/**
 * @param element - element to remove after the test.
 * @returns the same element.
 */
export function tracked<T extends Element>(element: T): T {
  injected.push(element)
  return element
}

/**
 * @param id - PrimeReact style ID of the element.
 * @returns a style element placed in document.head without a proxy.
 */
export function seedStyle(id: string): HTMLStyleElement {
  const element = styleElement()
  element.setAttribute('data-primereact-style-id', id)
  document.head.appendChild(element)
  return element
}

/** Remove every element created by a test. */
export function removeStyles(): void {
  injected.splice(0).forEach((element) => element.remove())
}
