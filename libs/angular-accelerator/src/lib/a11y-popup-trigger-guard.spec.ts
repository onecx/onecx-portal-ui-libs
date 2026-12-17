import { existsSync, readdirSync, readFileSync, statSync } from 'fs'
import { basename, dirname, join } from 'path'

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

/** Returns the value bound to each attribute name of an opening tag (empty string for valueless attributes). */
function attributeValues(tag: string): Record<string, string> {
  const values: Record<string, string> = {}
  const attr = /(?:^|\s)([[(]?[A-Za-z_@*][\w.:-]*(?:\.[\w-]+)*[\])]?(?:\.[\w-]+)*)(?:\s*=\s*"([^"]*)")?/g
  let m: RegExpExecArray | null
  while ((m = attr.exec(tag.replace(/^<[\w-]+/, '')))) values[m[1]] = m[2] ?? ''
  return values
}

const forbiddenOnHost = /^(\[attr\.)?aria-|^\[?(attr\.)?tabindex\]?$|^\(key(down|up|press)(\.|\))/i
const popupToggles = /\((click|onClick)\)="[^"]*\b(menu|op|overlay|popover)\b/
const memberName = /^[\w$][\w$]*$/

/**
 * True when the tag toggles a popup without announcing it. Only an attribute named exactly `pt` exempts, and then
 * only when the bound expression carries aria-haspopup, either in the tag or in the component source it names.
 */
function haspopupOffender(tag: string, componentSource = ''): boolean {
  if (!popupToggles.test(tag)) return false
  const values = attributeValues(tag)
  if ('aria-haspopup' in values) return false
  const bound = values['[pt]']
  if (bound === undefined) return true
  if (bound.includes('aria-haspopup')) return false
  const member = bound.replace(/\(\)$/, '')
  // a member counts only when its declaration in the component source carries aria-haspopup too
  return !memberName.test(member) || !declarationHaspopup(componentSource, member)
}

/** True when the member is declared in the component source and that declaration mentions aria-haspopup. */
function declarationHaspopup(componentSource: string, member: string): boolean {
  const declaration = componentSource
    .split('\n')
    .filter((line) => new RegExp(`\\b${member}\\s*=`).test(line))
    .join('\n')
  return declaration.includes('aria-haspopup')
}

/** Reads the sibling component source so the guard can resolve a [pt] binding declared in component code. */
function componentSourceOf(file: string): string {
  const source = join(dirname(file), basename(file).replace(/\.html$/, '.ts'))
  return existsSync(source) ? readFileSync(source, 'utf8') : ''
}

const TOGGLE = '(click)="menu.toggle($event)"'
const DECLARES_HASPOPUP = 'const openButtonPt = computed(() => ({ root: { "aria-haspopup": "dialog" } }))'

/** [template, component source, expected offender] for the `pt` exemption self-test. */
const PT_EXEMPTION_CASES: [string, string, boolean][] = [
  [`<button ${TOGGLE} [pt]="someOtherPt"></button>`, '', true],
  [`<button ${TOGGLE} [attr.accept]="x"></button>`, '', true],
  [`<button ${TOGGLE} [pt]="{ root: { 'aria-haspopup': 'dialog' } }"></button>`, '', false],
  [`<button ${TOGGLE} aria-haspopup="dialog"></button>`, '', false],
  [`<button ${TOGGLE} [pt]="openButtonPt()"></button>`, DECLARES_HASPOPUP, false],
  [`<button ${TOGGLE} [pt]="someOtherPt()"></button>`, DECLARES_HASPOPUP, true],
]

function hostAttributeOffenders(files: string[]): string[] {
  return files.flatMap((file) =>
    openingTags(readFileSync(file, 'utf8'), 'p-button').flatMap((tag) =>
      attributeNames(tag)
        .filter((name) => forbiddenOnHost.test(name))
        .map((name) => `${file.replace(componentsDir, '')}: ${name}`)
    )
  )
}

function haspopupOffenders(files: string[]): string[] {
  return files.flatMap((file) => {
    const html = readFileSync(file, 'utf8')
    const source = componentSourceOf(file)
    return [...openingTags(html, 'button'), ...openingTags(html, 'p-button')]
      .filter((tag) => haspopupOffender(tag, source))
      .map((tag) => `${file.replace(componentsDir, '')}: ${tag.slice(0, 60)}`)
  })
}

describe('popup trigger guard', () => {
  const files = htmlFiles(componentsDir)

  it('scans the component templates', () => {
    expect(files.length).toBeGreaterThan(10)
  })

  it('does not allow aria-*, tabindex or key handlers on a p-button host', () => {
    expect(hostAttributeOffenders(files)).toEqual([])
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
    expect(haspopupOffenders(files)).toEqual([])
  })

  it('only exempts a popup trigger via a pt value that carries aria-haspopup (self-test of the guard)', () => {
    expect(PT_EXEMPTION_CASES.map(([tag, source, expected]) => [expected, haspopupOffender(tag, source)])).toEqual([
      [true, true],
      [true, true],
      [false, false],
      [false, false],
      [false, false],
      [true, true],
    ])
  })

  it('resolves the sibling component source from an absolute template path (self-test of the guard)', () => {
    const htmlFile = files.find((file) => file.endsWith('filter-view.component.html'))

    expect(htmlFile).toBeDefined()
    expect(componentSourceOf(htmlFile as string)).toContain('class FilterViewComponent')
  })
})
