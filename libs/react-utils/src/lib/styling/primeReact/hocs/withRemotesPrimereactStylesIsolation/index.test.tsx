import { render, screen } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { withRemotesPrimereactStylesIsolation } from '.'

vi.mock('../../contexts/remotes', () => ({
  PrimeReactStyleProvider: ({ children }: PropsWithChildren) => (
    <div data-testid="remotes-style-provider">{children}</div>
  ),
}))

const Greeting = ({ name }: { name: string }) => <span>Hello {name}</span>

describe('withRemotesPrimereactStylesIsolation', () => {
  it('given a component taking props, when the wrapped component is rendered, then it receives the same props', () => {
    const Wrapped = withRemotesPrimereactStylesIsolation(Greeting)

    render(<Wrapped name="OneCX" />)

    expect(screen.getByText('Hello OneCX')).toBeDefined()
  })

  it('given a wrapped component, when it is rendered, then its output is a child of the remotes PrimeReactStyleProvider', () => {
    const Wrapped = withRemotesPrimereactStylesIsolation(Greeting)

    render(<Wrapped name="OneCX" />)

    expect(screen.getByText('Hello OneCX').parentElement).toBe(screen.getByTestId('remotes-style-provider'))
  })
})
