import type * as axe from 'axe-core'

/**
 * Loads axe-core. The module is resolved lazily so that importing `@onecx/angular-testing`
 * does not pull axe-core into the module graph of every spec; the peer dependency is only
 * needed when {@link expectNoAxeViolations} runs.
 *
 * `require` (not `await import`) is used on purpose: jest-preset-angular transforms CommonJS,
 * where `await import` of a CJS package is not supported under all test environments.
 */
export function loadAxeCore(): typeof axe {
  return require('axe-core')
}
