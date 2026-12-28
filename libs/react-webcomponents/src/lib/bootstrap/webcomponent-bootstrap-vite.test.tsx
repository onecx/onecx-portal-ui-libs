import { createElement } from 'react'
import { createViteAppWebComponent } from './webcomponent-bootstrap-vite'

// r2wc's CJS build is not callable through the default import under ts-jest, so the element class is stubbed here.
// The connectedCallback wrapper under test is kept as-is.
jest.mock('@r2wc/react-to-web-component', () => ({
  __esModule: true,
  default: () =>
    class extends HTMLElement {
      connectedCallback() {
        return undefined
      }
    },
}))

describe('createViteAppWebComponent', () => {
  it('marks the element as an MFE element with the given classes when it connects', () => {
    createViteAppWebComponent(() => createElement('div', null, 'app'), 'bootstrap-test-classes', ['first', 'second'])

    const element = document.createElement('bootstrap-test-classes')
    document.body.appendChild(element)

    expect(element.dataset.mfeElement).toBe('')
    expect(element.dataset.noPortalLayoutStyles).toBe('')
    expect(element.classList.contains('first')).toBe(true)
    expect(element.classList.contains('second')).toBe(true)
    element.remove()
  })

  it('marks the element without adding classes when none are given', () => {
    createViteAppWebComponent(() => createElement('div', null, 'app'), 'bootstrap-test-no-classes')

    const element = document.createElement('bootstrap-test-no-classes')
    document.body.appendChild(element)

    expect(element.dataset.mfeElement).toBe('')
    expect(element.classList.length).toBe(0)
    element.remove()
  })
})
