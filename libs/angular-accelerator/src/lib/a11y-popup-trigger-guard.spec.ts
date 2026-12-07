import { readdirSync, readFileSync, statSync } from 'fs'
import { join } from 'path'

/**
 * Guards for popup triggers (issue: popup trigger semantics).
 *
 * 1. A `p-button` host element has no role. Attributes such as aria-*, tabindex or key handlers on the host are
 *    invalid ARIA (axe aria-allowed-attr) and create a second tab stop. They belong on the inner native button
 *    (use the `pt` pass-through option `{ root: { ... } }`).
 * 2. Buttons (native or p-button) that toggle a popup via a template reference named menu, op, overlay or popover
 *    must announce `aria-haspopup`. Triggers that open popups from component code are not detected.
 */
const componentsDir = join(__dirname)

function htmlFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry)
    return statSync(full).isDirectory() ? htmlFiles(full) : full.endsWith('.html') ? [full] : []
  })
}

/** Returns the raw text of every opening tag with the given name (attribute values may contain '>' inside quotes). */
function openingTags(html: string, tag: string): string[] {
  const result: string[] = []
  const start = new RegExp(`<${tag}(?=[\\s>/])`, 'g')
  let match: RegExpExecArray | null
  while ((match = start.exec(html))) {
    let i = match.index + match[0].length
    let quote: string | null = null
    for (; i < html.length; i++) {
      const c = html[i]
      if (quote) {
        if (c === quote) quote = null
      } else if (c === '"' || c === "'") {
        quote = c
      } else if (c === '>') {
        break
      }
    }
    result.push(html.slice(match.index, i + 1))
  }
  return result
}

function attributeNames(tag: string): string[] {
  const names: string[] = []
  const attr = /(?:^|\s)([[(]?[A-Za-z_@*][\w.:-]*(?:\.[\w-]+)*[\])]?(?:\.[\w-]+)*)(?=\s*=|\s|\/?>)/g
  // strip quoted values first so their content is not parsed as attributes
  const stripped = tag.replace(/"[^"]*"|'[^']*'/g, '""')
  let m: RegExpExecArray | null
  while ((m = attr.exec(stripped.replace(/^<[\w-]+/, '')))) names.push(m[1])
  return names
}

const forbiddenOnHost = /^(\[attr\.)?aria-|^\[?(attr\.)?tabindex\]?$|^\(key(down|up|press)(\.|\))/i

/**
 * True when a popup toggle announces its popup semantics: either `aria-haspopup` (direct or bound) is an
 * attribute on the tag itself, or it is set inside a `pt` pass-through value such as
 * `pt="{ root: { 'aria-haspopup': 'menu' } }"`. A `[pt]` that does not verifiably contain `aria-haspopup`
 * (e.g. an opaque binding expression) is NOT exempt.
 */
function hasAriaHasPopup(tag: string): boolean {
  if (attributeNames(tag).some((name) => /aria-haspopup/i.test(name))) return true
  const pt = tag.match(/(?:^|\s)\(?\[?pt\]?\s*=\s*(?:"([^"]*)"|'([^']*)')/)
  return !!pt && /aria-haspopup/i.test(pt[1] ?? pt[2] ?? '')
}

describe('popup trigger guard', () => {
  const files = htmlFiles(componentsDir)

  it('scans the component templates', () => {
    expect(files.length).toBeGreaterThan(10)
  })

  it('does not allow aria-*, tabindex or key handlers on a p-button host', () => {
    const offenders = files.flatMap((file) =>
      openingTags(readFileSync(file, 'utf8'), 'p-button').flatMap((tag) =>
        attributeNames(tag)
          .filter((name) => forbiddenOnHost.test(name))
          .map((name) => `${file.replace(componentsDir, '')}: ${name}`)
      )
    )
    expect(offenders).toEqual([])
  })

  it('detects offenders (self-test of the guard)', () => {
    const tag = openingTags(
      '<p-button tabindex="0" [attr.aria-expanded]="a > b" (keydown.enter)="x()" ariaLabel="ok"></p-button>',
      'p-button'
    )[0]
    expect(attributeNames(tag).filter((n) => forbiddenOnHost.test(n))).toEqual([
      'tabindex',
      '[attr.aria-expanded]',
      '(keydown.enter)',
    ])
  })

  it('requires aria-haspopup on buttons that toggle a popup', () => {
    const toggles = /\((click|onClick)\)="[^"]*\b(menu|op|overlay|popover)\b/
    const offenders = files.flatMap((file) => {
      const html = readFileSync(file, 'utf8')
      return [...openingTags(html, 'button'), ...openingTags(html, 'p-button')]
        .filter((tag) => toggles.test(tag) && !hasAriaHasPopup(tag))
        .map((tag) => `${file.replace(componentsDir, '')}: ${tag.slice(0, 60)}`)
    })
    expect(offenders).toEqual([])
  })
})
