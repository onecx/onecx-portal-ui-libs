import { removeAllMfeUsagesFromStyles, removeAllRcUsagesFromStyles } from './app-styles-lifecycle.utils'
import { useStyleForMfe, useStyleForRc } from './app-styles-usage.utils'
import { addStyleToHead } from './dom-style.utils'

const addStyle = (scopeId: string) => addStyleToHead('', { appStyles: scopeId })

afterEach(() => {
  document.head.querySelectorAll('style').forEach((style) => style.remove())
})

describe('removeAllRcUsagesFromStyles', () => {
  it('given a style only used by the slot, when its usages are removed, then the style is removed', () => {
    const style = addStyle('x')
    useStyleForRc(style, 'main')

    removeAllRcUsagesFromStyles('w', 'main')

    expect(style.isConnected).toBe(false)
  })

  it('given a style also used by the MFE, when slot usages are removed, then only the slot marker goes', () => {
    const style = addStyle('y')
    useStyleForRc(style, 'main')
    useStyleForMfe(style)

    removeAllRcUsagesFromStyles('w', 'main')

    expect(style.isConnected).toBe(true)
    expect(style.getAttributeNames()).toEqual(['data-app-styles', 'data-mfe-styles'])
  })

  it('given styles of another slot and of the given scope, when slot usages are removed, then they stay', () => {
    const otherSlot = addStyle('z')
    const ownScope = addStyle('w')
    useStyleForRc(otherSlot, 'footer')
    useStyleForRc(ownScope, 'main')

    removeAllRcUsagesFromStyles('w', 'main')

    expect(otherSlot.getAttributeNames()).toEqual(['data-app-styles', 'data-slot-footer-styles'])
    expect(ownScope.getAttributeNames()).toEqual(['data-app-styles', 'data-slot-main-styles'])
  })
})

describe('removeAllMfeUsagesFromStyles', () => {
  it('given MFE styles of two scopes, when usages are removed, then only the given scope keeps its style', () => {
    const other = addStyle('x')
    const ownScope = addStyle('w')
    useStyleForMfe(other)
    useStyleForMfe(ownScope)

    removeAllMfeUsagesFromStyles('w')

    expect(other.isConnected).toBe(false)
    expect(ownScope.getAttributeNames()).toEqual(['data-app-styles', 'data-mfe-styles'])
  })
})
