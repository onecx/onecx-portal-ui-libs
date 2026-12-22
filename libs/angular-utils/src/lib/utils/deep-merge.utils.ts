export function isObject(item: any): any {
  return item && typeof item === 'object' && !Array.isArray(item)
}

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
