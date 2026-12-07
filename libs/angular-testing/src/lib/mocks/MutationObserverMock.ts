export class MutationObserverMock {
  private readonly callback: any

  constructor(callback: any) {
    this.callback = callback
  }

  observe() {
    return undefined
  }

  disconnect() {
    return undefined
  }

  takeRecords() {
    return []
  }

  trigger(mutations: any) {
    this.callback(mutations, this)
  }
}

export function ensureMutationObserverMockExists() {
  const mockConstructor = MutationObserverMock as unknown as typeof globalThis.MutationObserver
  const isUsable =
    typeof globalThis.MutationObserver === 'function' &&
    typeof globalThis.MutationObserver.prototype?.observe === 'function'
  if (!isUsable) {
    globalThis.MutationObserver = mockConstructor
  }
}
