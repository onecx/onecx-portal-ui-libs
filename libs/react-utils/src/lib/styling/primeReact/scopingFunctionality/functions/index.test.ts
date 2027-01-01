import { getStyleFromNode, hash, normalizeForHash, scopeCss, shouldInclude } from './index'

function createElementWith(tag: string, attributes: Record<string, string> = {}): HTMLElement {
  const element = document.createElement(tag)
  Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, value))
  return element
}

const css = '/* first\n line */.a  {\n\n  color: red;  /* second */ }\n'

describe('normalizeForHash', () => {
  it('given comments and repeated whitespace, when normalizing, then both are removed and the result is trimmed', () => {
    expect(normalizeForHash(`  ${css}`, true)).toBe('.a { color: red; }')
  })

  it('given normalizing is switched off, when normalizing, then the input stays unchanged', () => {
    expect(normalizeForHash(css, false)).toBe(css)
  })
})

describe('hash', () => {
  // Reference values of the 32 bit djb2 (xor) hash in base 36.
  it.each([
    ['', '45h'],
    ['a', '3t1g'],
    ['.a { color: red; }', '1kqyooz'],
  ])('given %j, when hashing, then the stable hash %s is returned', (input, expected) => {
    expect(hash(input)).toBe(expected)
  })

  it('given two different strings, when hashing, then the hashes differ', () => {
    expect(hash('color: red')).not.toBe(hash('color: tan'))
  })
})

describe('getStyleFromNode', () => {
  it.each([
    ['the PrimeReact style id attribute', createElementWith('style', { 'data-primereact-style-id': 'base' })],
    ['a primereact_ element id', createElementWith('style', { id: 'primereact_x' })],
  ])('given a style with %s, when inspected, then it is returned', (_, style) => {
    expect(getStyleFromNode(style)).toBe(style)
  })

  it.each([
    ['a style without PrimeReact marks', createElementWith('style', { id: 'theme' })],
    ['an app style tag', createElementWith('style', { id: 'primereact_x', 'data-app-primereact-style': 'a' })],
    ['another element with the style id attribute', createElementWith('div', { 'data-primereact-style-id': 'base' })],
  ])('given %s, when inspected, then null is returned', (_, element) => {
    expect(getStyleFromNode(element)).toBeNull()
  })

  it('given a text node inside a PrimeReact style, when inspected, then the style is returned', () => {
    const style = createElementWith('style', { 'data-primereact-style-id': 'base' })
    const text = style.appendChild(document.createTextNode('.a {}'))

    expect(getStyleFromNode(text)).toBe(style)
  })

  it('given a text node inside another element, when inspected, then null is returned', () => {
    const text = createElementWith('div').appendChild(document.createTextNode('text'))

    expect(getStyleFromNode(text)).toBeNull()
  })

  it('given a text node without a parent, when inspected, then null is returned', () => {
    expect(getStyleFromNode(document.createTextNode('text'))).toBeNull()
  })

  it('given a comment inside a PrimeReact style, when inspected, then null is returned', () => {
    const style = createElementWith('style', { 'data-primereact-style-id': 'base' })
    const comment = style.appendChild(document.createComment('note'))

    expect(getStyleFromNode(comment)).toBeNull()
  })
})

describe('shouldInclude', () => {
  it('given an always included style id, when the CSS lacks the prefix, then it is included', () => {
    expect(shouldInclude('base', '.a {}', ['base'], 'app')).toBe(true)
  })

  it('given no prefix filter, when checked, then the style is included', () => {
    expect(shouldInclude('other', '.a {}', ['base'])).toBe(true)
  })

  it.each([
    ['.a { color: var(--app-color); }', true],
    ['.a { color: var(--other-color); }', false],
    ['.app- { color: red; }', false],
  ])('given the prefix filter app, when checking %s, then the result is %s', (content, expected) => {
    expect(shouldInclude('other', content, ['base'], 'app')).toBe(expected)
  })
})

describe('scopeCss', () => {
  it('given a limit selector, when scoping, then the block is limited to it', () => {
    expect(scopeCss('.a {}', '.root', '.limit')).toBe('@scope(.root) to (.limit){\n.a {}\n}\n')
  })

  it('given no limit selector, when scoping, then the block has only the root', () => {
    expect(scopeCss('.a {}', '.root')).toBe('@scope(.root){\n.a {}\n}\n')
  })

  it('given :root selectors, when scoping, then each becomes :scope', () => {
    expect(scopeCss(':root {} :root .a {}', '.r')).toBe('@scope(.r){\n:scope {} :scope .a {}\n}\n')
  })

  it('given a longer pseudo class starting with :root, when scoping, then it stays', () => {
    expect(scopeCss(':rooted {}', '.r')).toBe('@scope(.r){\n:rooted {}\n}\n')
  })
})
