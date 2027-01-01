import { getOrCreateScopedStyleContainer, getRealStyleContainer } from './scopedStyleContainer'
import { nextProductId, removeStyles, seedStyle, styleElement, tracked } from './scopedStyleContainer.spec-setup'

const BUTTON = 'style[data-primereact-style-id="button"]'

describe('scoped style container', () => {
  afterEach(removeStyles)

  it('given the same product ID, when requested twice, then the same container is returned', () => {
    const id = nextProductId()

    expect(getOrCreateScopedStyleContainer(id)).toBe(getOrCreateScopedStyleContainer(id))
  })

  it('given two product IDs, when requested, then the containers differ', () => {
    expect(getOrCreateScopedStyleContainer(nextProductId())).not.toBe(getOrCreateScopedStyleContainer(nextProductId()))
  })

  it('given the real style container, when requested, then it is document.head', () => {
    expect(getRealStyleContainer()).toBe(document.head)
  })

  it('given the style of this product, when queried by the plain ID, then it is found', () => {
    const productId = nextProductId()
    const style = seedStyle(`button-${productId}`)

    expect(getOrCreateScopedStyleContainer(productId).querySelector(BUTTON)).toBe(style)
  })

  it('given an ID with another product suffix, when queried, then the style of this product is found', () => {
    const productId = nextProductId()
    const style = seedStyle(`button-${productId}`)
    const container = getOrCreateScopedStyleContainer(productId)

    expect(container.querySelector('style[data-primereact-style-id="button-other|other"]')).toBe(style)
  })

  it("given only another product's style, when queried, then nothing is found", () => {
    seedStyle(`button-${nextProductId()}`)

    expect(getOrCreateScopedStyleContainer(nextProductId()).querySelector(BUTTON)).toBeNull()
  })

  it('given styles of two products, when all are queried by ID, then only those of this product are found', () => {
    const productId = nextProductId()
    const own = seedStyle(`button-${productId}`)
    seedStyle(`button-${nextProductId()}`)

    expect(Array.from(getOrCreateScopedStyleContainer(productId).querySelectorAll(BUTTON))).toStrictEqual([own])
  })

  it('given an unrelated selector, when queried, then it is passed through', () => {
    const style = styleElement()
    style.setAttribute('class', 'non-prime')
    document.head.appendChild(style)

    expect(getOrCreateScopedStyleContainer(nextProductId()).querySelector('.non-prime')).toBe(style)
  })

  it('given a property of document.head, when read, then the real value is returned', () => {
    expect(getOrCreateScopedStyleContainer(nextProductId()).innerHTML).toBe(document.head.innerHTML)
  })

  it('given another method of document.head, when called, then it works on document.head', () => {
    const style = seedStyle('button')

    getOrCreateScopedStyleContainer(nextProductId()).removeChild(style)

    expect(style.isConnected).toBe(false)
  })

  it('given a method taken off the container, when called on its own, then it works on document.head', () => {
    const style = seedStyle('button')
    const { contains } = getOrCreateScopedStyleContainer(nextProductId())

    expect(contains(style)).toBe(true)
  })

  it('given an element that is no style, when appended, then it lands in document.head', () => {
    const meta = tracked(document.createElement('meta'))

    getOrCreateScopedStyleContainer(nextProductId()).appendChild(meta)

    expect(meta.parentElement).toBe(document.head)
  })
})
