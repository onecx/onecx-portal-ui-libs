import { render, screen } from '@testing-library/react'
import { useLocation } from 'react-router'
import { useSyncedLocation } from '../hooks/useSyncedLocation'
import { withSyncedRouter } from './withSyncedRouter'

const LocationProbe = ({ label }: { label: string }) => {
  const { pathname } = useLocation()
  const { url } = useSyncedLocation()
  return <output aria-label={label}>{`${pathname}|${url}`}</output>
}

describe('withSyncedRouter', () => {
  const originalPath = window.location.pathname

  beforeEach(() => {
    window.history.replaceState(null, '', '/orders/42')
  })

  afterEach(() => {
    window.history.replaceState(null, '', originalPath)
  })

  it('given a wrapped component, when it renders, then it reads the router and the synced location', () => {
    const Wrapped = withSyncedRouter(LocationProbe)

    render(<Wrapped label="probe" />)

    expect(screen.getByRole('status').textContent).toBe('/orders/42|/orders/42')
  })

  it('given a wrapped component, when it renders with props, then the component receives them', () => {
    const Wrapped = withSyncedRouter(LocationProbe)

    render(<Wrapped label="order location" />)

    expect(screen.queryByRole('status', { name: 'order location' })).not.toBeNull()
  })
})
