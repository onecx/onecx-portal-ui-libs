import { render, screen } from '@testing-library/react'
import type { ComponentType } from 'react'
import { useAppGlobals } from '../../../../utils/withAppGlobals'
import { withApp } from '.'

// Each marker reads the app globals, as the real providers do to build their scope.
const Marker = ({ testId, Component }: { testId: string; Component: ComponentType }) => (
  <div data-testid={testId} data-product={useAppGlobals().PRODUCT_NAME}>
    <Component />
  </div>
)

const mark = (testId: string) => (Component: ComponentType) => () => <Marker testId={testId} Component={Component} />

vi.mock('../withAppPrimereactStylesIsolation', () => ({
  withAppPrimereactStylesIsolation: (Component: ComponentType) => mark('style-isolation')(Component),
}))
vi.mock('../withAppStyles', () => ({
  withAppStyles: (Component: ComponentType) => mark('style-registry')(Component),
}))
vi.mock('../../../../utils/withBaseProviders', () => ({
  withBaseProviders: (Component: ComponentType) => mark('base-providers')(Component),
}))

const appGlobals = { PRODUCT_NAME: 'p', APP_ID: 'a' }
const Globals = () => <span>{JSON.stringify(useAppGlobals())}</span>
const renderWrapped = () => {
  const Wrapped = withApp(Globals, appGlobals)
  render(<Wrapped />)
  return screen.getByText(JSON.stringify(appGlobals))
}

describe('withApp', () => {
  it('given app globals, when the wrapped component is rendered, then useAppGlobals returns them inside it', () => {
    const content = renderWrapped()

    expect(content).toBeDefined()
  })

  it.each([
    ['app PrimeReact isolation provider', 'style-isolation'],
    ['app StyleRegistry', 'style-registry'],
    ['base providers', 'base-providers'],
  ])('given app globals, when the wrapped component is rendered, then it is inside the %s', (_name, testId) => {
    const content = renderWrapped()

    expect(screen.getByTestId(testId).contains(content)).toBe(true)
    expect(screen.getByTestId(testId).dataset['product']).toBe('p')
  })
})
