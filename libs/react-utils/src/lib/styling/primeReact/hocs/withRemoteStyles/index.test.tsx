import { render, screen } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { withRemoteStyles } from '.'

vi.mock('../../theme/StyleRegistry', () => ({
  default: ({ children }: PropsWithChildren) => <div data-testid="style-registry">{children}</div>,
}))

const Greeting = ({ name }: { name: string }) => <span>Hello {name}</span>

describe('withRemoteStyles', () => {
  it('given a component taking props, when the wrapped component is rendered, then it receives the same props', () => {
    const Wrapped = withRemoteStyles(Greeting)

    render(<Wrapped name="OneCX" />)

    expect(screen.getByText('Hello OneCX')).toBeDefined()
  })

  it('given a wrapped component, when it is rendered, then its output is a child of the theme StyleRegistry', () => {
    const Wrapped = withRemoteStyles(Greeting)

    render(<Wrapped name="OneCX" />)

    expect(screen.getByText('Hello OneCX').parentElement).toBe(screen.getByTestId('style-registry'))
  })
})
