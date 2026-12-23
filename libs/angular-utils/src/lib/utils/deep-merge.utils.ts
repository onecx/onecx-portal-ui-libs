export function isObject(item: any): any {
  return item && typeof item === 'object' && !Array.isArray(item)
}

/**
 * Deep-merges `source` into a shallow copy of `target`; later/source values win on
 * conflicting keys. Recurses only when both values at a key are plain objects; an
 * object source value replaces a primitive/null/array target value. Arrays are
 * replaced, not merged. Nested object values are taken by reference (not cloned).
 */
export function mergeDeep(target: any, source: any): any {
  const output = Object.assign({}, target)
  if (isObject(target) && isObject(source)) {
    Object.keys(source).forEach((key) => {
      if (isObject(source[key]) && isObject(target[key])) output[key] = mergeDeep(target[key], source[key])
      else Object.assign(output, { [key]: source[key] })
    })
  }
  return output
}
