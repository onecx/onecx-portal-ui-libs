import { readRedirectTrail, REDIRECT_TRAIL_KEY } from './redirect-trail'

function setTrailState(record: unknown, url = '/app/edit') {
  window.history.replaceState({ [REDIRECT_TRAIL_KEY]: record }, '', url)
}

describe('readRedirectTrail', () => {
  it('given a trail record without the expected shape, returns an empty trail', () => {
    setTrailState({ target: '/app/edit' })

    expect(readRedirectTrail()).toEqual([])
  })

  it('given a trail recorded for another location, returns an empty trail', () => {
    setTrailState({ target: '/app/other', ancestors: ['/app/login'] })

    expect(readRedirectTrail()).toEqual([])
  })

  it('given a trail with invalid ancestors, returns an empty trail', () => {
    setTrailState({ target: '/app/edit', ancestors: [1, 2] })

    expect(readRedirectTrail()).toEqual([])
  })

  it('given a trail recorded for the current location, returns its ancestors', () => {
    setTrailState({ target: '/app/edit', ancestors: ['/app/login'] })

    expect(readRedirectTrail()).toEqual(['/app/login'])
  })
})
