import { render, screen } from '@testing-library/react'
import type { ComponentType } from 'react'
import { useAppGlobals } from '../../../../utils/withAppGlobals'
import { withRemote } from '.'

// Each marker reads the app globals, as the real providers do to build their scope.
const Marker = ({ testId, Component }: { testId: string; Component: ComponentType }) => (
  <div data-testid={testId} data-product={useAppGlobals().PRODUCT_NAME}>
    <Component />
  </div>
)

const mark = (testId: string) => (Component: ComponentType) => () => <Marker testId={testId} Component={Component} />

vi.mock('../withRemotesPrimereactStylesIsolation', () => ({
  withRemotesPrimereactStylesIsolation: (Component: ComponentType) => mark('style-isolation')(Component),
}))
vi.mock('../withRemoteStyles', () => ({
  withRemoteStyles: (Component: ComponentType) => mark('style-registry')(Component),
}))
vi.mock('../../../../utils/withBaseProviders', () => ({
  withBaseProviders: (Component: ComponentType) => mark('base-providers')(Component),
}))

const appGlobals = { PRODUCT_NAME: 'p', APP_ID: 'a' }
const Globals = () => <span>{JSON.stringify(useAppGlobals())}</span>
const renderWrapped = () => {
  const Wrapped = withRemote(Globals, appGlobals)
  render(<Wrapped />)
  return screen.getByText(JSON.stringify(appGlobals))
}

describe('withRemote', () => {
  it('given app globals, when the wrapped remote component is rendered, then useAppGlobals returns them inside it', () => {
    const content = renderWrapped()

    expect(content).toBeDefined()
  })

  it.each([
    ['remotes PrimeReact isolation provider', 'style-isolation'],
    ['remote StyleRegistry', 'style-registry'],
    ['base providers', 'base-providers'],
  ])('given app globals, when the wrapped remote component is rendered, then it is inside the %s', (_name, testId) => {
    const content = renderWrapped()

    expect(screen.getByTestId(testId).contains(content)).toBe(true)
    expect(screen.getByTestId(testId).dataset['product']).toBe('p')
  })
})
