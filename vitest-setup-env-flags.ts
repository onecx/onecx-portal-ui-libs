// Must run before zone.js is loaded. zone.js wraps MutationObserver and drops the class methods of
// happy-dom's implementation ("observe is not a function"), which breaks axe-core.
;(globalThis as Record<string, unknown>)['__Zone_disable_MutationObserver'] = true
