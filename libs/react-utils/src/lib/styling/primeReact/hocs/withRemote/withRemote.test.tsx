import type { ComponentType } from 'react'
import { withBaseProviders } from '../../../../utils/withBaseProviders'
import { withRemote } from './index'

jest.mock('../../../../utils/withBaseProviders', () => ({
  withBaseProviders: jest.fn((Component: ComponentType) => Component),
}))
jest.mock('../../../../utils/withAppGlobals', () => ({ withAppGlobals: (Component: ComponentType) => Component }))
jest.mock('../withRemotesPrimereactStylesIsolation', () => ({
  withRemotesPrimereactStylesIsolation: (Component: ComponentType) => Component,
}))
jest.mock('../withRemoteStyles', () => ({ withRemoteStyles: (Component: ComponentType) => Component }))

describe('withRemote', () => {
  it("connects the base providers with the 'remote' entrypoint", () => {
    const Component = () => null

    withRemote(Component, {} as Parameters<typeof withRemote>[1])

    expect(withBaseProviders).toHaveBeenCalledWith(Component, { entrypoint: 'remote' })
  })
})
