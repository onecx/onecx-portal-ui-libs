/**
 * @vitest-environment jsdom
 */

import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { ImageRepositoryService } from '@onecx/integration-interface'
import { ImageRepositoryProvider, useImageRepositoryService } from './imageRepositoryContext'

describe('ImageRepositoryProvider', () => {
  const supplied: ImageRepositoryService[] = []

  afterEach(() => {
    supplied.splice(0).forEach((service) => service.destroy())
  })

  it('given no provider, when useImageRepositoryService is rendered, then it throws', () => {
    expect(() => renderHook(() => useImageRepositoryService())).toThrow(
      'useImageRepositoryService must be used within an ImageRepositoryProvider'
    )
  })

  it('given no service in value, when the provider mounts, then a default service is provided', () => {
    const { result } = renderHook(() => useImageRepositoryService(), { wrapper: ImageRepositoryProvider })

    expect(result.current.imageRepositoryService).toBeInstanceOf(ImageRepositoryService)
  })

  it('given a service in value, when the provider mounts, then that service is provided', () => {
    const imageRepositoryService = new ImageRepositoryService()
    supplied.push(imageRepositoryService)
    const wrapper = ({ children }: { children: ReactNode }) => (
      <ImageRepositoryProvider value={{ imageRepositoryService }}>{children}</ImageRepositoryProvider>
    )

    const { result } = renderHook(() => useImageRepositoryService(), { wrapper })

    expect(result.current.imageRepositoryService).toBe(imageRepositoryService)
  })
})
