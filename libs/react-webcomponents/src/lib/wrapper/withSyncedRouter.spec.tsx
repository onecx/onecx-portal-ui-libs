import { render, screen } from '@testing-library/react'
import '../../../test-support/synced-location-scoping.fixture'
import { useSyncedLocation } from '../hooks/useSyncedLocation'
import { withSyncedRouter } from './withSyncedRouter'

describe('withSyncedRouter', () => {
  it('renders the component inside a synced router and forwards its props', () => {
    window.history.replaceState(null, '', '/wrapped/page')
    const Probe = ({ label }: { label: string }) => {
      const { url } = useSyncedLocation()
      return <output>{`${label}: ${url}`}</output>
    }
    const Wrapped = withSyncedRouter(Probe)

    render(<Wrapped label="synced" />)

    expect(screen.getByText('synced: /wrapped/page')).toBeInTheDocument()
  })
})
