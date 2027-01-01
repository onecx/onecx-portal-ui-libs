import { APP_ID, Injector } from '@angular/core'
import {
  findElementWithStyleDataOrIntermediateStyleData,
  getStyleDataFromInjector,
  getStyleDataOrIntermediateStyleData,
} from './dom-style.utils'

function addElement(tagName: string, dataset: Record<string, string>, parent: HTMLElement = document.body) {
  const element = document.createElement(tagName)
  Object.assign(element.dataset, dataset)
  parent.append(element)
  return element
}

const withAppId = (appId: object | string) => ({
  injector: Injector.create({ providers: [{ provide: APP_ID, useValue: appId }] }),
})

afterEach(() => document.body.replaceChildren())

describe('getStyleDataOrIntermediateStyleData', () => {
  it('given an element with style data, when read, then its values are returned', () => {
    const element = addElement('div', { styleId: 'a|b', noPortalLayoutStyles: '', mfeElement: 'true' })

    expect(getStyleDataOrIntermediateStyleData(element)).toEqual({
      styleId: 'a|b',
      noPortalLayoutStyles: '',
      mfeElement: 'true',
    })
  })

  it('given a child of an element with intermediate data, when read, then the ancestor values are returned', () => {
    const parent = addElement('div', {
      intermediateStyleId: 'c|d',
      intermediateNoPortalLayoutStyles: '',
      intermediateMfeElement: 'true',
    })
    const child = addElement('span', {}, parent)

    expect(getStyleDataOrIntermediateStyleData(child)).toEqual({
      styleId: 'c|d',
      noPortalLayoutStyles: '',
      mfeElement: 'true',
    })
  })

  it('given two ancestors with style data, when read, then the closest one wins', () => {
    const outer = addElement('div', { styleId: 'outer|app' })
    const inner = addElement('div', { styleId: 'inner|app' }, outer)
    const child = addElement('span', {}, inner)

    expect(findElementWithStyleDataOrIntermediateStyleData(child)).toBe(inner)
  })

  it('given own and intermediate style ids, when read, then the own style id wins', () => {
    const element = addElement('div', { styleId: 'a|b', intermediateStyleId: 'c|d' })

    expect(getStyleDataOrIntermediateStyleData(element)?.styleId).toBe('a|b')
  })
})

describe('elements without style data', () => {
  it('given no ancestor with style data, when searched, then nothing is found', () => {
    const child = addElement('span', {}, addElement('div', {}))

    expect(findElementWithStyleDataOrIntermediateStyleData(child)).toBeNull()
    expect(getStyleDataOrIntermediateStyleData(child)).toBeNull()
  })

  it('given the window as event target, when searched, then nothing is found', () => {
    expect(findElementWithStyleDataOrIntermediateStyleData(window)).toBeNull()
    expect(getStyleDataOrIntermediateStyleData(window)).toBeNull()
  })
})

describe('getStyleDataFromInjector', () => {
  it('given an app element with style data, when read through the injector, then its style data is returned', () => {
    addElement('my-app', { styleId: 'a|b' })

    expect(getStyleDataFromInjector(withAppId({ appElementName: 'my-app' }))?.styleId).toBe('a|b')
  })

  it.each([
    { state: 'no injector', object: {} },
    { state: 'an injector without an app id', object: { injector: Injector.create({ providers: [] }) } },
    { state: 'an app id without an element name', object: withAppId('ng') },
    { state: 'an app element missing in the document', object: withAppId({ appElementName: 'other-app' }) },
    { state: 'an app element without style data', object: withAppId({ appElementName: 'my-app' }) },
  ])('given $state, when read, then null is returned', ({ object }) => {
    addElement('my-app', {})

    expect(getStyleDataFromInjector(object)).toBeNull()
  })
})
