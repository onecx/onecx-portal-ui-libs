import {
  getAllStylesUsedByKey,
  getStyleUsageCount,
  getStyleUsageCountForRc,
  isStyleUsedByMfe,
  removeMfeUsageFromStyle,
  removeRcUsageFromStyle,
  slotNameToPropertyName,
  useStyleForMfe,
  useStyleForRc,
} from './app-styles-usage.utils'

const createStyle = () => document.createElement('style')

afterEach(() => {
  document.head.querySelectorAll('style').forEach((style) => style.remove())
  document.body.replaceChildren()
})

describe('usage count', () => {
  it('given a style used by the MFE and two slots, when counted, then the count is 3', () => {
    const style = createStyle()
    useStyleForMfe(style)
    useStyleForRc(style, 'main')
    useStyleForRc(style, 'footer')

    expect(getStyleUsageCount(style)).toBe(3)
  })

  it('given a style without markers, when counted, then the count is 0', () => {
    expect(getStyleUsageCount(createStyle())).toBe(0)
  })
})

describe('MFE usage', () => {
  it('given a style without markers, when checked, then it is not used by the MFE', () => {
    expect(isStyleUsedByMfe(createStyle())).toBe(false)
  })

  it('given a style, when the MFE registers, then it carries the MFE attribute', () => {
    const style = createStyle()

    useStyleForMfe(style)

    expect(isStyleUsedByMfe(style)).toBe(true)
    expect(style.getAttribute('data-mfe-styles')).toBe('')
  })

  it('given a style used by the MFE, when the usage is removed, then the MFE attribute is gone', () => {
    const style = createStyle()
    useStyleForMfe(style)

    removeMfeUsageFromStyle(style)

    expect(isStyleUsedByMfe(style)).toBe(false)
    expect(style.hasAttribute('data-mfe-styles')).toBe(false)
  })
})

describe('RC usage', () => {
  it('given a style, when a component of a hyphenated slot registers, then it carries the slot attribute', () => {
    const style = createStyle()

    useStyleForRc(style, 'side-bar')

    expect(style.getAttribute('data-slot-side-bar-styles')).toBe('')
    expect(getStyleUsageCount(style)).toBe(1)
  })

  it('given a style used by a slot, when the usage is removed, then the slot attribute is gone', () => {
    const style = createStyle()
    useStyleForRc(style, 'side-bar')

    removeRcUsageFromStyle(style, 'side-bar')

    expect(style.hasAttribute('data-slot-side-bar-styles')).toBe(false)
    expect(getStyleUsageCount(style)).toBe(0)
  })

  it('given two components of one slot and one of another, when counted, then there is one usage per slot', () => {
    const style = createStyle()
    useStyleForRc(style, 'main')
    useStyleForRc(style, 'main')
    useStyleForRc(style, 'footer')

    expect(getStyleUsageCount(style)).toBe(2)
    expect(getStyleUsageCountForRc(style)).toBe(2)
  })

  it('given two slots, when one usage is removed, then only the other slot marker remains', () => {
    const style = createStyle()
    useStyleForRc(style, 'main')
    useStyleForRc(style, 'footer')

    removeRcUsageFromStyle(style, 'main')

    expect(style.getAttributeNames()).toEqual(['data-slot-footer-styles'])
  })
})

describe('getAllStylesUsedByKey', () => {
  it('given marked and unmarked styles, when read by key, then only marked head styles are returned', () => {
    const marked = createStyle()
    const inBody = createStyle()
    useStyleForMfe(marked)
    useStyleForMfe(inBody)
    document.head.append(marked, createStyle())
    document.body.append(inBody)

    expect(getAllStylesUsedByKey('data-mfe-styles')).toEqual([marked])
  })

  it('given a key no style carries, when read, then the list is empty', () => {
    document.head.append(createStyle())

    expect(getAllStylesUsedByKey('data-unknown')).toEqual([])
  })
})

describe('slotNameToPropertyName', () => {
  it.each([
    ['slotSide-barStyles', 'slotSideBarStyles'],
    ['slotSide-bar-leftStyles', 'slotSideBarLeftStyles'],
    ['slotMainStyles', 'slotMainStyles'],
  ])('given %s, when converted, then the property name is %s', (name, property) => {
    expect(slotNameToPropertyName(name)).toBe(property)
  })
})
