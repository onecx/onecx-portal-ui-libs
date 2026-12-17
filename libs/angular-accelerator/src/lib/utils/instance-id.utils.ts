import { DestroyRef, InjectionToken, inject } from '@angular/core'

const occupiedSlots = new Map<string, Set<number>>()

export const HEADER_ID_SCOPE = 'ocx-page-header'
export const HEADER_ID_SUFFIX = new InjectionToken<string>('Composed header id suffix')

/**
 * Returns a suffix that makes the static element ids of a component unique per live instance, so that
 * `for`, `aria-labelledby`, `aria-describedby` and `aria-controls` of two instances on one page never
 * point at each other's elements.
 *
 * The first live instance of a scope gets an empty suffix and therefore keeps the legacy ids
 * (e.g. `searchButton`) that consumer e2e tests and harnesses rely on. Every further live instance gets
 * `-1`, `-2`, ... (e.g. `searchButton-1`). A slot is released when its instance is destroyed and then reused.
 *
 * Must be called in an injection context (e.g. a field initializer).
 *
 * The slot registry is module-level state: it is shared by everything that loads this copy of the library, but
 * not across separately bundled copies (e.g. two microfrontends that each bundle the library), and it is not
 * SSR-safe (on a server it would be shared across requests). Ids of different bundle copies can therefore collide.
 *
 * @param scope name that groups the instances, usually the component selector
 * @returns `''` for the first live instance, `-<n>` otherwise
 */
export function injectInstanceIdSuffix(scope: string): string {
  let slots = occupiedSlots.get(scope)
  if (!slots) {
    slots = new Set<number>()
    occupiedSlots.set(scope, slots)
  }
  let slot = 0
  while (slots.has(slot)) {
    slot++
  }
  slots.add(slot)
  const scopeSlots = slots
  inject(DestroyRef).onDestroy(() => scopeSlots.delete(slot))
  return slot === 0 ? '' : `-${slot}`
}
