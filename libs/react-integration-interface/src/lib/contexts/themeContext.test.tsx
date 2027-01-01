/**
 * @vitest-environment jsdom
 */

import { cleanup, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { CurrentThemeTopic } from '@onecx/integration-interface'
import { ThemeProvider, useTheme } from './themeContext'

const supplied: CurrentThemeTopic[] = []

const nextTick = () => new Promise<void>((resolve) => setTimeout(resolve, 0))

function renderWithSuppliedTopic() {
  const currentTheme$ = new CurrentThemeTopic()
  supplied.push(currentTheme$)
  const wrapper = ({ children }: { children: ReactNode }) => (
    <ThemeProvider value={{ currentTheme$ }}>{children}</ThemeProvider>
  )
  return { currentTheme$, ...renderHook(() => useTheme(), { wrapper }) }
}

afterEach(async () => {
  cleanup()
  // The provider destroys its own topic one tick after the unmount.
  await nextTick()
  vi.restoreAllMocks()
  supplied.splice(0).forEach((topic) => topic.destroy())
})

describe('useTheme', () => {
  it('given no provider, when useTheme is rendered, then it throws', () => {
    expect(() => renderHook(() => useTheme())).toThrow('useTheme must be used within a ThemeProvider')
  })

  it('given no value, when the provider mounts, then currentTheme$ is a theme topic', () => {
    const { result } = renderHook(() => useTheme(), { wrapper: ThemeProvider })

    expect(result.current.currentTheme$).toBeInstanceOf(CurrentThemeTopic)
  })

  it('given a supplied topic, when the provider mounts, then that topic is provided', () => {
    const { result, currentTheme$ } = renderWithSuppliedTopic()

    expect(result.current.currentTheme$).toBe(currentTheme$)
  })
})

describe('ThemeProvider topic ownership', () => {
  it('given a supplied topic, when the provider unmounts, then the topic is not destroyed', async () => {
    const { currentTheme$, unmount } = renderWithSuppliedTopic()
    const destroy = vi.spyOn(currentTheme$, 'destroy')

    unmount()
    await nextTick()

    expect(destroy).not.toHaveBeenCalled()
  })

  it('given its own topic, when the provider unmounts, then the topic is destroyed', async () => {
    const { result, unmount } = renderHook(() => useTheme(), { wrapper: ThemeProvider })
    const destroy = vi.spyOn(result.current.currentTheme$, 'destroy')

    unmount()

    await vi.waitFor(() => expect(destroy).toHaveBeenCalled())
  })
})
