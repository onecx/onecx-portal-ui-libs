import { getStyleUsageCount, slotNameToPropertyName } from '../utils/app-styles-usage.utils'
import {
  dataAppStylesAttribute,
  dataAppStylesKey,
  dataMfeStylesAttribute,
  dataMfeStylesKey,
  dataRcStylesAttribute,
  dataRcStylesKey,
  dataShellStylesAttribute,
  dataShellStylesKey,
} from './constants'

describe('style constants', () => {
  it.each([
    ['main', 'slotMainStyles'],
    ['footer', 'slotFooterStyles'],
  ])('given the slot %s, when the key is built, then it is %s', (slotName, key) => {
    expect(dataRcStylesKey(slotName)).toBe(key)
  })

  it.each([
    ['main', 'data-slot-main-styles'],
    ['side-bar', 'data-slot-side-bar-styles'],
  ])('given the slot %s, when the attribute is built, then it is %s', (slotName, attribute) => {
    expect(dataRcStylesAttribute(slotName)).toBe(attribute)
  })

  it('given the slot attribute is set, when read through the slot key, then both denote one usage', () => {
    const style = document.createElement('style')

    style.toggleAttribute(dataRcStylesAttribute('side-bar'), true)

    expect(style.dataset[slotNameToPropertyName(dataRcStylesKey('side-bar'))]).toBeDefined()
    expect(getStyleUsageCount(style)).toBe(1)
  })

  it.each([
    { name: 'app', attribute: dataAppStylesAttribute, key: dataAppStylesKey },
    { name: 'MFE', attribute: dataMfeStylesAttribute, key: dataMfeStylesKey },
    { name: 'shell', attribute: dataShellStylesAttribute, key: dataShellStylesKey },
  ])('given the $name styles attribute is set, when read through its key, then it is found', ({ attribute, key }) => {
    const style = document.createElement('style')

    style.toggleAttribute(attribute, true)

    expect(style.dataset[key]).toBeDefined()
  })
})
