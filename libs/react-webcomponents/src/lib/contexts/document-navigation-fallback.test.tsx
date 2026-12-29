import { fireEvent, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { base, mount, resetScopingFixture } from '../../../test-support/synced-location-scoping.fixture'
import { useSyncedNavigation } from './syncedNavigation'

jest.mock('react-router', () => {
  const { TextDecoder, TextEncoder } = jest.requireActual<typeof import('node:util')>('node:util')
  Object.assign(globalThis, { TextDecoder, TextEncoder })
  return jest.requireActual('react-router')
})

function NavigationControls() {
  const navigate = useNavigate()
  const { replaceWithResult } = useSyncedNavigation()
  const [outcome, setOutcome] = useState('')
  return (
    <>
      <button
        onClick={() => {
          void replaceWithResult?.(`${base}#replace`).then(setOutcome)
        }}
      >
        Replace
      </button>
      <button onClick={() => navigate(`${base}#push`)}>Push</button>
      <output data-testid="outcome">{outcome}</output>
    </>
  )
}

describe('document-navigation fallback', () => {
  beforeEach(resetScopingFixture)
  afterEach(() => {
    jest.restoreAllMocks()
    jest.useRealTimers()
  })

  it('given replacement fails, reports an initiated document replacement as applied', async () => {
    mount('remote', <NavigationControls />)
    jest.spyOn(window.history, 'replaceState').mockImplementation(() => {
      throw new DOMException('history limit reached', 'SecurityError')
    })

    fireEvent.click(screen.getByText('Replace'))

    await waitFor(() => expect(screen.getByTestId('outcome')).toHaveTextContent('applied'))
    expect(window.location.hash).toBe('#replace')
  })

  it('given a push fails, initiates a document assignment', () => {
    mount('remote', <NavigationControls />)
    jest.spyOn(window.history, 'pushState').mockImplementation(() => {
      throw new DOMException('history limit reached', 'SecurityError')
    })

    fireEvent.click(screen.getByText('Push'))

    expect(window.location.hash).toBe('#push')
  })
})
