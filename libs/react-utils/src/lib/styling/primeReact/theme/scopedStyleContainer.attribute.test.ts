import { getOrCreateScopedStyleContainer } from './scopedStyleContainer'
import { nextProductId, removeStyles, styleElement, tracked } from './scopedStyleContainer.spec-setup'

const ID = 'data-primereact-style-id'

function appended(productId: string): HTMLStyleElement {
  const style = styleElement()
  getOrCreateScopedStyleContainer(productId).appendChild(style)
  return style
}

describe('style ID of elements appended through a scoped container', () => {
  afterEach(removeStyles)

  // Keep first: only the first container of this file installs the patch, which coverage maps to its test.
  it('given several containers, when an ID is written, then the product is added only once', () => {
    getOrCreateScopedStyleContainer('first')
    const style = appended('second')

    style.setAttribute(ID, 'button')

    expect(style.getAttribute(ID)).toBe('button-second')
  })

  it.each([
    ['button', 'button'],
    ['button-AppA|AppA', 'button'],
    ['undefined-dialog', 'dialog'],
  ])('given the ID %s, when written, then it is scoped to this product', (written, name) => {
    const productId = nextProductId()
    const style = appended(productId)

    style.setAttribute(ID, written)

    expect(style.getAttribute(ID)).toBe(`${name}-${productId}`)
  })

  it('given an element not appended through a container, when the ID is written, then it is unchanged', () => {
    const style = styleElement()

    style.setAttribute(ID, 'button')

    expect(style.getAttribute(ID)).toBe('button')
  })

  it('given another attribute, when written, then its value is unchanged', () => {
    const style = appended(nextProductId())

    style.setAttribute('nonce', 'abc123')

    expect(style.getAttribute('nonce')).toBe('abc123')
  })

  it('given the style of one product, when another product writes the same name, then both keep their own', () => {
    const idA = nextProductId()
    const idB = nextProductId()
    const first = appended(idA)
    const second = appended(idB)

    first.setAttribute(ID, 'button')
    second.setAttribute(ID, 'button')

    expect([first.getAttribute(ID), second.getAttribute(ID)]).toEqual([`button-${idA}`, `button-${idB}`])
  })
})

describe('PrimeReact style injection', () => {
  afterEach(removeStyles)

  function inject(container: HTMLElement, name: string): Element {
    const existing = container.querySelector(`style[${ID}="${name}"]`)
    const style = existing ?? tracked(document.createElement('style'))
    container.appendChild(style)
    style.setAttribute(ID, name)
    return style
  }

  it('given a shared PrimeReact that passes a foreign suffix, when injected twice, then one element exists', () => {
    const container = getOrCreateScopedStyleContainer(nextProductId())

    const first = inject(container, 'button-AppA|AppA')

    expect(inject(container, 'button-AppA|AppA')).toBe(first)
  })
})
