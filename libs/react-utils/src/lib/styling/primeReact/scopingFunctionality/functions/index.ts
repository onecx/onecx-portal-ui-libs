/**
 * Removes CSS block comments in linear time. An unterminated comment is kept as-is.
 */
function stripCssComments(css: string): string {
  let result = ''
  let cursor = 0
  let start = css.indexOf('/*')
  while (start !== -1) {
    const end = css.indexOf('*/', start + 2)
    if (end === -1) break
    result += css.slice(cursor, start)
    cursor = end + 2
    start = css.indexOf('/*', cursor)
  }
  return result + css.slice(cursor)
}

/**
 * Normalizes CSS for hashing by removing comments and extra whitespace.
 *
 * @param css - Raw CSS string.
 * @param normalize - Whether to normalize before hashing.
 * @returns Normalized CSS string.
 */
export function normalizeForHash(css: string, normalize: boolean): string {
  if (!normalize) return css
  return stripCssComments(css)
    .replaceAll(/\s+/g, ' ')
    .trim()
}

/**
 * Computes a stable hash for a string.
 *
 * @param s - Input string.
 * @returns Hash string.
 */
export function hash(s: string): string {
  let h = 5381
  for (let i = 0; i < s.length; i++) h = (h * 33) ^ (s.codePointAt(i) as number)
  return (h >>> 0).toString(36)
}

/**
 * Checks if an element is a PrimeReact style tag.
 *
 * @param el - Element to inspect.
 * @returns True if the element is a PrimeReact style tag.
 */
function isPrimeReactStyle(el: HTMLElement): boolean {
  return (
    el.tagName === 'STYLE' &&
    el.dataset.appPrimereactStyle === undefined &&
    (el.dataset.primereactStyleId !== undefined || el.id.startsWith('primereact_'))
  )
}

/**
 * Extracts a PrimeReact style element from a node.
 *
 * @param n - Node to inspect.
 * @returns PrimeReact style element or null.
 */
export function getStyleFromNode(n: Node): HTMLStyleElement | null {
  if (n.nodeType === Node.ELEMENT_NODE && isPrimeReactStyle(n as HTMLElement)) return n as HTMLStyleElement
  if (n.nodeType === Node.TEXT_NODE) {
    const p = n.parentNode as HTMLElement | null
    if (p && isPrimeReactStyle(p)) return p as HTMLStyleElement
  }
  return null
}

/**
 * Determines if a style block should be included based on prefixes/allowlist.
 *
 * @param styleId - Style identifier.
 * @param css - Raw CSS string.
 * @param alwaysIncludeStyleIds - Style ids to always include.
 * @param prefixFilter - Optional CSS variable prefix filter.
 * @returns True if the style should be included.
 */
export function shouldInclude(
  styleId: string,
  css: string,
  alwaysIncludeStyleIds: string[],
  prefixFilter?: string
): boolean {
  if (alwaysIncludeStyleIds.includes(styleId)) return true
  if (!prefixFilter) return true
  return css.includes(`--${prefixFilter}-`)
}

/**
 * Wraps CSS in an @scope block for the given root/limit selectors.
 *
 * @param css - Raw CSS string.
 * @param scopeRootSelector - Root selector for scoping.
 * @param scopeLimitSelector - Optional limit selector for scoping.
 * @returns Scoped CSS string.
 */
export function scopeCss(css: string, scopeRootSelector: string, scopeLimitSelector?: string): string {
  const prelude = scopeLimitSelector
    ? `@scope(${scopeRootSelector}) to (${scopeLimitSelector})`
    : `@scope(${scopeRootSelector})`
  const body = css.replaceAll(/:root\b/g, ':scope')
  return `${prelude}{\n${body}\n}\n`
}
