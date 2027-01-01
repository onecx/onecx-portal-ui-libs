import { addStyleToHead, createStyleUsedByMfeRc, replaceStyleContent } from './dom-style.utils'

afterEach(() => {
  document.head.querySelectorAll('style').forEach((style) => style.remove())
})

describe('addStyleToHead', () => {
  it('given css and attributes, when added, then a style with them is the last element of the head', () => {
    const style = addStyleToHead('a{}', { appStyles: 'x', mfeStyles: '' })

    expect(document.head.lastElementChild).toBe(style)
    expect(style.textContent).toBe('a{}')
    expect(style.getAttribute('data-app-styles')).toBe('x')
    expect(style.hasAttribute('data-mfe-styles')).toBe(true)
  })

  it('given css without attributes, when added, then the style has no attributes', () => {
    const style = addStyleToHead('a{}')

    expect(document.head.lastElementChild).toBe(style)
    expect(style.getAttributeNames()).toEqual([])
  })
})

describe('replaceStyleContent', () => {
  it('given a style element, when its content is replaced, then it is returned with the new content', () => {
    const style = document.createElement('style')

    const result = replaceStyleContent(style, 'b{}')

    expect(result).toBe(style)
    expect(style.textContent).toBe('b{}')
  })

  it('given a selector of a head style, when replaced, then that style is returned with the new content', () => {
    const style = addStyleToHead('a{}', { appStyles: 'x' })

    const result = replaceStyleContent('style[data-app-styles="x"]', 'b{}')

    expect(result).toBe(style)
    expect(style.textContent).toBe('b{}')
  })

  it('given a selector matching nothing, when replaced, then null is returned and no style changes', () => {
    const style = addStyleToHead('a{}', { appStyles: 'x' })

    const result = replaceStyleContent('style[data-app-styles="y"]', 'b{}')

    expect(result).toBeNull()
    expect(style.textContent).toBe('a{}')
  })
})

describe('createStyleUsedByMfeRc', () => {
  it('given an MFE, when its style is created, then an empty head style marked for the MFE is returned', () => {
    const style = createStyleUsedByMfeRc('a|b', { type: 'mfe' })

    expect(style.parentElement).toBe(document.head)
    expect(style.textContent).toBe('')
    expect(style.getAttribute('data-app-styles')).toBe('a|b')
    expect(style.getAttributeNames()).toEqual(['data-app-styles', 'data-mfe-styles'])
  })

  it('given an RC, when its style is created, then an empty head style marked for its slot is returned', () => {
    const style = createStyleUsedByMfeRc('a|b', { type: 'rc', slotName: 'main' })

    expect(style.parentElement).toBe(document.head)
    expect(style.textContent).toBe('')
    expect(style.getAttributeNames()).toEqual(['data-app-styles', 'data-slot-main-styles'])
  })
})
