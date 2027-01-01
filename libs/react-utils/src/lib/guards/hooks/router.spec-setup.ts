import { createContext, createElement, useContext, type ReactNode } from 'react'
import { createMemoryRouter, RouterProvider, type Location } from 'react-router'
import type { GuardsHandle } from '../utils/guard-handles.utils'

const HookHost = createContext<ReactNode>(null)

function HookOutlet() {
  return useContext(HookHost)
}

/**
 * Build a data router that renders the hook under test on every path.
 * @param handle - route handle of the only route.
 * @returns the router, to navigate with, and the wrapper for renderHook.
 */
export function guardedRouter(handle: GuardsHandle) {
  const router = createMemoryRouter([{ path: '*', handle, Component: HookOutlet }], { initialEntries: ['/'] })
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(HookHost.Provider, { value: children }, createElement(RouterProvider, { router }))
  return { router, wrapper }
}

/**
 * Build a navigation target.
 * @param pathname - path of the target.
 * @returns location with the path as key.
 */
export function targetLocation(pathname: string): Location {
  return { pathname, search: '', hash: '', state: null, key: pathname }
}
