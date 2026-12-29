import type { Location } from 'react-router'
import { ShellRequestListeners } from './shell-request-listeners'

const location = { pathname: '/app/list', search: '', hash: '', state: null, key: 'k' } as Location

describe('ShellRequestListeners', () => {
  it('given an unsubscribed listener, does not notify it while other listeners still receive requests', () => {
    const listeners = new ShellRequestListeners()
    const removed = jest.fn()
    const kept = jest.fn()
    const unsubscribe = listeners.subscribe(removed)
    listeners.subscribe(kept)

    unsubscribe()
    listeners.notify(location)

    expect(removed).not.toHaveBeenCalled()
    expect(kept).toHaveBeenCalledWith(location)
  })

  it('given a failing request listener, still notifies the remaining listeners', () => {
    const listeners = new ShellRequestListeners()
    const later = jest.fn()
    listeners.subscribe(() => {
      throw new Error('boom')
    })
    listeners.subscribe(later)

    listeners.notify(location)

    expect(later).toHaveBeenCalledWith(location)
  })

  it('given failure listeners, notifies only them and survives a throwing failure listener', () => {
    const listeners = new ShellRequestListeners()
    const requestListener = jest.fn()
    const failure = jest.fn()
    listeners.subscribe(requestListener)
    listeners.subscribeFailure(() => {
      throw new Error('boom')
    })
    const unsubscribe = listeners.subscribeFailure(failure)

    listeners.notifyFailure(location)
    expect(failure).toHaveBeenCalledWith(location)
    expect(requestListener).not.toHaveBeenCalled()

    unsubscribe()
    listeners.notifyFailure(location)
    expect(failure).toHaveBeenCalledTimes(1)
  })
})
