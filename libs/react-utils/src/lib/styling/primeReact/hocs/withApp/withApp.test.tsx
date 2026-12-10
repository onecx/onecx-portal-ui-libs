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
})
