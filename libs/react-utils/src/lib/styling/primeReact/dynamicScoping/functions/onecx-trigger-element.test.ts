import { getOnecxTriggerElement } from './onecx-trigger-element'

describe('getOnecxTriggerElement', () => {
  afterEach(() => {
    Reflect.deleteProperty(window, 'onecxTriggerElement')
  })

  it('given no trigger element on the global, when read, then undefined is returned', () => {
    expect(getOnecxTriggerElement()).toBeUndefined()
  })

  it('given an element on the global, when read, then that element is returned', () => {
    const element = document.createElement('div')
    window.onecxTriggerElement = element

    expect(getOnecxTriggerElement()).toBe(element)
  })

  it('given null on the global, when read, then null is returned', () => {
    window.onecxTriggerElement = null

    expect(getOnecxTriggerElement()).toBeNull()
  })
})
