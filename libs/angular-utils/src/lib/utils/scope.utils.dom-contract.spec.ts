import * as scope from './scope.utils'

// Applications built with different library versions share one document: these names must not change.
describe('style scoping DOM contract', () => {
  it.each([
    [scope.dataStyleIdKey, 'data-style-id'],
    [scope.dataStyleIsolationKey, 'data-style-isolation'],
    [scope.dataNoPortalLayoutStylesKey, 'data-no-portal-layout-styles'],
    [scope.dataMfeElementKey, 'data-mfe-element'],
    [scope.dataIntermediateStyleIdKey, 'data-intermediate-style-id'],
    [scope.dataIntermediateMfeElementKey, 'data-intermediate-mfe-element'],
    [scope.dataIntermediateStyleIsolationKey, 'data-intermediate-style-isolation'],
    [scope.dataIntermediateNoPortalLayoutStylesKey, 'data-intermediate-no-portal-layout-styles'],
    [scope.dataPortalLayoutStylesKey, 'data-portal-layout-styles-styles'],
    [scope.dataDynamicPortalLayoutStylesKey, 'data-dynamic-content-portal-layout-styles'],
    [scope.dataOnecxDynamicContainerKey, 'data-onecx-dynamic-container'],
  ])('given the dataset key %s, when an element is marked with it, then it has the attribute %s', (key, name) => {
    const element = document.createElement('div')

    element.dataset[key] = ''

    expect(element.getAttributeNames()).toEqual([name])
  })

  it.each([
    [scope.dataStyleIdAttribute, 'data-style-id'],
    [scope.dataStyleIsolationAttribute, 'data-style-isolation'],
    [scope.dataNoPortalLayoutStylesAttribute, 'data-no-portal-layout-styles'],
    [scope.dataMfeElementAttribute, 'data-mfe-element'],
    [scope.dataIntermediateStyleIdAttribute, 'data-intermediate-style-id'],
    [scope.dataIntermediateMfeElementAttribute, 'data-intermediate-mfe-element'],
    [scope.dataIntermediateStyleIsolationAttribute, 'data-intermediate-style-isolation'],
    [scope.dataIntermediateNoPortalLayoutStylesAttribute, 'data-intermediate-no-portal-layout-styles'],
    [scope.dataDynamicPortalLayoutStylesAttribute, 'data-dynamic-content-portal-layout-styles'],
    [scope.dataOnecxDynamicContainerAttribute, 'data-onecx-dynamic-container'],
    [scope.dataVariableOverrideIdAttribute, 'data-variable-override-id'],
    [scope.dataPortalLayoutStylesAttribute, 'data-portal-layout-styles'],
    [scope.onecxDynamicContainerSelectorPrefix, 'onecx-dynamic'],
    [scope.onecxDynamicContainerSelectorPrefixWithDash, 'onecx-dynamic-'],
  ])('given the published name %s, when compared with the contract, then it is %s', (published, name) => {
    expect(published).toBe(name)
  })
})

function createElement(...attributes: string[]): HTMLElement {
  const element = document.createElement('div')
  attributes.forEach((attribute) => element.setAttribute(attribute, ''))
  return element
}

describe('portal layout style selectors', () => {
  it.each([
    [['data-style-id'], true],
    [['data-style-id', 'data-no-portal-layout-styles'], false],
    [[], false],
  ])('given an element with %j, when matched as a layout style scope, then the result is %s', (names, expected) => {
    const element = createElement(...names)

    expect(element.matches(scope.portalLayoutStylesSheetId)).toBe(expected)
  })

  it.each([
    [[], true],
    [['data-no-portal-layout-styles'], false],
  ])('given a body child with %j, when matched as dynamic content, then the result is %s', (names, expected) => {
    const element = createElement(...names)
    document.body.append(element)

    const result = element.matches(scope.dynamicPortalLayoutStylesSheetId)
    element.remove()

    expect(result).toBe(expected)
  })
})
