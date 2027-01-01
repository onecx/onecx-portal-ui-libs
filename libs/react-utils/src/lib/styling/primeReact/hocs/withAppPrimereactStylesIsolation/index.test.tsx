import { render, screen } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { withAppPrimereactStylesIsolation } from '.'

vi.mock('../../contexts/app', () => ({
  PrimeReactStyleProvider: ({ children }: PropsWithChildren) => <div data-testid="app-style-provider">{children}</div>,
}))

const Greeting = ({ name }: { name: string }) => <span>Hello {name}</span>

describe('withAppPrimereactStylesIsolation', () => {
  it('given a component taking props, when the wrapped component is rendered, then it receives the same props', () => {
    const Wrapped = withAppPrimereactStylesIsolation(Greeting)

    render(<Wrapped name="OneCX" />)

    expect(screen.getByText('Hello OneCX')).toBeDefined()
  })

  it('given a wrapped component, when it is rendered, then its output is a child of the app PrimeReactStyleProvider', () => {
    const Wrapped = withAppPrimereactStylesIsolation(Greeting)

    render(<Wrapped name="OneCX" />)

    expect(screen.getByText('Hello OneCX').parentElement).toBe(screen.getByTestId('app-style-provider'))
  })
})
