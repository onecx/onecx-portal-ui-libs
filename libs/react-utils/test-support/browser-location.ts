import { act } from '@testing-library/react'
import type { CurrentLocationTopicPayload } from '@onecx/integration-interface'

export function resetBrowserLocation(path: string) {
  document.querySelector('base')?.remove()
  const element = document.createElement('base')
  element.setAttribute('href', '/app/')
  document.head.append(element)
  window.history.replaceState({}, '', path)
}

export function publishShellLocation(options: {
  path: string
  url: string
  listeners: ((location: CurrentLocationTopicPayload) => void)[]
}) {
  act(() => {
    window.history.pushState({}, '', options.path)
    options.listeners[0]({ url: options.url, isFirst: false })
  })
}
