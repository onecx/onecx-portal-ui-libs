import { render } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { withBaseProviders } from './withBaseProviders'

jest.mock('@onecx/react-integration-interface', () => ({
  AppStateProvider: ({ children }: PropsWithChildren) => <div data-testid="app-state">{children}</div>,
  ConfigurationProvider: ({ children }: PropsWithChildren) => <div data-testid="config">{children}</div>,
  UserProvider: ({ children }: PropsWithChildren) => <div data-testid="user">{children}</div>,
}))

jest.mock('@onecx/react-webcomponents', () => ({
  SyncedRouterProvider: ({ children, entrypoint }: PropsWithChildren<{ entrypoint?: string }>) => (
    <div data-testid="router" data-entrypoint={entrypoint ?? 'none'}>
      {children}
    </div>
  ),
}))

jest.mock('../guards/connector/guards-connector', () => ({
  GuardsConnector: ({ children }: PropsWithChildren) => <div data-testid="guards">{children}</div>,
}))

jest.mock('./translationBridge', () => ({
  TranslationBridge: () => null,
}))

describe('withBaseProviders', () => {
  const TestComponent = ({ label }: { label: string }) => label

  it('should wrap a component with all base providers', () => {
    const Wrapped = withBaseProviders(TestComponent)
    const { container, getByTestId } = render(<Wrapped label="hello" />)

    expect(getByTestId('app-state')).toBeDefined()
    expect(getByTestId('config')).toBeDefined()
    expect(getByTestId('router')).toBeDefined()
    expect(getByTestId('user')).toBeDefined()
    expect(container.textContent).toContain('hello')
  })

  it('should put the GuardsConnector directly inside the synced router, around the rest', () => {
    const Wrapped = withBaseProviders(TestComponent)
    const { getByTestId } = render(<Wrapped label="hello" />)

    const guards = getByTestId('guards')
    expect(guards.parentElement).toBe(getByTestId('router'))
    expect(guards.contains(getByTestId('user'))).toBe(true)
  })

  it('should render the synced router without an entrypoint by default', () => {
    const Wrapped = withBaseProviders(TestComponent)
    const { getByTestId } = render(<Wrapped label="hello" />)

    expect(getByTestId('router').dataset['entrypoint']).toBe('none')
  })

  it.each(['app', 'remote'] as const)('should pass the %s entrypoint to the synced router', (entrypoint) => {
    const Wrapped = withBaseProviders(TestComponent, { entrypoint })
    const { getByTestId } = render(<Wrapped label="hello" />)

    expect(getByTestId('router').dataset['entrypoint']).toBe(entrypoint)
  })
})
