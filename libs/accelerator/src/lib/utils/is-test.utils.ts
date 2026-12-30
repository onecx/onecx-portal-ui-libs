/**
 * Utility function to determine if the code is running in a test environment.
 * It checks for Jasmine, Jest and Vitest (including Vitest browser mode).
 *
 * @returns {boolean} - Returns true if running in a test environment, otherwise false.
 */
export function isTest(): boolean {
  if (typeof (globalThis as { jasmine?: unknown }).jasmine !== 'undefined') {
    return true
  }
  // Vitest browser mode has no `process`, only the Vitest worker global.
  if (typeof (globalThis as { __vitest_worker__?: unknown }).__vitest_worker__ !== 'undefined') {
    return true
  }
  if (
    typeof process !== 'undefined' &&
    (process.env?.['JEST_WORKER_ID'] !== undefined || process.env?.['VITEST'] !== undefined)
  ) {
    return true
  }
  return false
}
