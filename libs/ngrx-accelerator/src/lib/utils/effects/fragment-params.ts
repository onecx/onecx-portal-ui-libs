/**
 * Returns the prefix of a URL fragment of the form `<prefix>?a=b&c=d`, including the `?`.
 *
 * Splits at the first `?` only; a fragment without `?` is the prefix itself.
 *
 * @param fragment the fragment after the `#`, without the `#` itself
 * @returns the part before the first `?` plus `?`, e.g. `search?`
 */
export function getFragmentPrefix(fragment: string): string {
  const separatorIndex = fragment.indexOf('?')
  return (separatorIndex === -1 ? fragment : fragment.slice(0, separatorIndex)) + '?'
}

/**
 * Parses a URL fragment of the form `<prefix>?a=b&c=d` into a params record.
 *
 * Splits at the first `?` only, so values containing `?` are kept intact, and
 * collects repeated keys into arrays so that multi-value criteria such as
 * `status=A&status=B` survive a round trip.
 *
 * @param fragment the fragment after the `#`, without the `#` itself
 * @returns the params after the first `?`; a repeated key maps to `string[]`, a single key to `string`.
 * When the fragment contains a `?`, the record has no prototype (`Object.create(null)`), so consumer
 * code must use own-property checks (e.g. `Object.hasOwn(params, key)`) instead of prototype methods
 * such as `hasOwnProperty` on the record itself.
 */
export function parseFragmentParams(fragment: string): Record<string, string | string[]> {
  if (!fragment) return {}
  const separatorIndex = fragment.indexOf('?')
  if (separatorIndex === -1) return {}

  // Own-key record so fragment keys such as `__proto__` or `constructor` cannot alter the prototype
  const params: Record<string, string | string[]> = Object.create(null)
  for (const [key, value] of new URLSearchParams(fragment.slice(separatorIndex + 1))) {
    const previous = params[key]
    if (previous === undefined) {
      params[key] = value
    } else if (Array.isArray(previous)) {
      params[key] = [...previous, value]
    } else {
      params[key] = [previous, value]
    }
  }
  return params
}
