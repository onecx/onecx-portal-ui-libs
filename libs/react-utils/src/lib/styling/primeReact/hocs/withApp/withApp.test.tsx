import type { ComponentType } from 'react'
import { withBaseProviders } from '../../../../utils/withBaseProviders'
import { withApp } from './index'

jest.mock('../../../../utils/withBaseProviders', () => ({
  withBaseProviders: jest.fn((Component: ComponentType) => Component),
}))
jest.mock('../../../../utils/withAppGlobals', () => ({ withAppGlobals: (Component: ComponentType) => Component }))
jest.mock('../withAppPrimereactStylesIsolation', () => ({
  withAppPrimereactStylesIsolation: (Component: ComponentType) => Component,
}))
jest.mock('../withAppStyles', () => ({ withAppStyles: (Component: ComponentType) => Component }))

describe('withApp', () => {
  it("connects the base providers with the 'app' entrypoint", () => {
    const Component = () => null

    withApp(Component, {} as Parameters<typeof withApp>[1])

    expect(withBaseProviders).toHaveBeenCalledWith(Component, { entrypoint: 'app' })
  })

  it('given pre-registered activation guards, when wrapping an app, then forwards them to base providers', () => {
    const Component = () => null
    const options = {
      canActivateGuards: [
        {
          path: (appBasePath: string | undefined) => (appBasePath ? `${appBasePath}/admin/*` : '/app/admin/*'),
          guard: () => false,
        },
      ],
    }

    withApp(Component, {} as Parameters<typeof withApp>[1], options)

    expect(withBaseProviders).toHaveBeenCalledWith(Component, { ...options, entrypoint: 'app' })
  })
})
