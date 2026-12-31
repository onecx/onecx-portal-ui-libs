// Vitest keeps the BroadcastChannel of Node in the DOM environments. With it, a delayed topic
// message is posted to a channel that `destroy()` already closed, which Vitest reports as an unhandled error.
Reflect.deleteProperty(globalThis, 'BroadcastChannel')
