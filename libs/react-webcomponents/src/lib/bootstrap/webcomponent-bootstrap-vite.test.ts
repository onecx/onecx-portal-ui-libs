import { createElement, type FunctionComponent } from 'react'
import { createViteAppWebComponent } from './webcomponent-bootstrap-vite'

const App: FunctionComponent = () => createElement('p', null, 'app content')

function connect(elementName: string, attributes: Record<string, string> = {}): HTMLElement {
  const element = document.createElement(elementName)
  Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, value))
  document.body.append(element)
  return element
}

describe('createViteAppWebComponent', () => {
  afterEach(() => {
    document.body.replaceChildren()
  })

  it('given a component and a name, when called, then the custom element is defined', () => {
    createViteAppWebComponent(App, 'app-a')

    expect(customElements.get('app-a')).toBeDefined()
  })

  it('given a defined element, when it connects, then it is marked for the portal', () => {
    createViteAppWebComponent(App, 'app-b')

    const element = connect('app-b')

    expect({ ...element.dataset }).toEqual({ mfeElement: '', noPortalLayoutStyles: '' })
  })

  it('given class names, when the element connects, then it has these classes', () => {
    createViteAppWebComponent(App, 'app-c', ['x', 'y'])

    const element = connect('app-c')

    expect([...element.classList]).toEqual(['x', 'y'])
  })

  it('given no class names, when the element connects, then no class attribute is added', () => {
    createViteAppWebComponent(App, 'app-d')

    const element = connect('app-d')

    expect(element.hasAttribute('class')).toBe(false)
  })

  it('given a defined element, when it connects, then the component is rendered into it', async () => {
    createViteAppWebComponent(App, 'app-e')

    const element = connect('app-e')

    await vi.waitFor(() => expect(element.textContent).toBe('app content'))
  })

  it('given a component declaring prop types, when the element has such an attribute, then no prop is passed', async () => {
    const Greeting: FunctionComponent<{ name?: string }> = ({ name = 'nobody' }) => createElement('p', null, name)
    Greeting.propTypes = { name: () => null }
    createViteAppWebComponent(Greeting, 'app-f')

    const element = connect('app-f', { name: 'somebody' })

    await vi.waitFor(() => expect(element.textContent).toBe('nobody'))
  })
})
