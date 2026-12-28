import { getStyleFromNode, scopeCss } from './index'

describe('scopeCss', () => {
  it('wraps the css in a scope rule and rewrites :root to :scope', () => {
    expect(scopeCss(':root { --a: 1; }', '.app')).toBe('@scope(.app){\n:scope { --a: 1; }\n}\n')
  })

  it('adds a limit selector to the scope rule when provided', () => {
    expect(scopeCss('a {}', '.app', '.content')).toBe('@scope(.app) to (.content){\na {}\n}\n')
  })
})

describe('getStyleFromNode', () => {
  it('returns a PrimeReact style element', () => {
    const style = document.createElement('style')
    style.id = 'primereact_theme'
    expect(getStyleFromNode(style)).toBe(style)
  })

  it('returns the parent style element for a text node inside it', () => {
    const style = document.createElement('style')
    style.setAttribute('data-primereact-style-id', 'x')
    const text = document.createTextNode('a{}')
    style.appendChild(text)
    expect(getStyleFromNode(text)).toBe(style)
  })

  it('ignores app-owned, non-style, and detached nodes', () => {
    const appStyle = document.createElement('style')
    appStyle.setAttribute('data-primereact-style-id', 'x')
    appStyle.setAttribute('data-app-primereact-style', '')
    const div = document.createElement('div')
    const orphanText = document.createTextNode('x')
    const plainStyleText = document.createTextNode('y')
    document.createElement('style').appendChild(plainStyleText)
    expect(getStyleFromNode(appStyle)).toBeNull()
    expect(getStyleFromNode(div)).toBeNull()
    expect(getStyleFromNode(orphanText)).toBeNull()
    expect(getStyleFromNode(plainStyleText)).toBeNull()
    expect(getStyleFromNode(document.createComment('c'))).toBeNull()
  })
})
