// Jest's jsdom environment has no BroadcastChannel, Vitest keeps the one of Node. With it, a delayed topic
// message is posted to a channel that `destroy()` already closed, which Vitest reports as an unhandled error.
Reflect.deleteProperty(globalThis, 'BroadcastChannel')
