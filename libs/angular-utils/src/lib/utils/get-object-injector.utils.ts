import { Injector } from '@angular/core'

/**
 * Returns the injector of an object, taken from its first property that is set, in the order
 * `injector`, `_injector`, `__injector`, `___injector`.
 *
 * @returns `undefined` if the object is missing or has none of these properties
 */
export function getInjector(object: any): Injector | undefined {
  return object?.injector ?? object?._injector ?? object?.__injector ?? object?.___injector
}
