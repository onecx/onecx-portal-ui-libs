import { DestroyRef, EnvironmentInjector, createEnvironmentInjector } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { ResultsAnnouncementService } from './results-announcement.service'

describe('ResultsAnnouncementService', () => {
  let service: ResultsAnnouncementService

  /** Registers a search header and returns its injector, which is destroyed with the search header. */
  function registerSearchHeader(): EnvironmentInjector {
    const injector = createEnvironmentInjector([], TestBed.inject(EnvironmentInjector))
    service.registerSearchHeader(injector.get(DestroyRef))
    return injector
  }

  beforeEach(() => {
    service = TestBed.inject(ResultsAnnouncementService)
  })

  describe('search header registration', () => {
    it('given no search header is registered, when the presence is read, then no search header is present', () => {
      expect(service.searchHeaderPresent()).toBe(false)
    })

    it('given a registered search header, when the presence is read, then a search header is present', () => {
      registerSearchHeader()

      expect(service.searchHeaderPresent()).toBe(true)
    })

    it('given a registered search header, when it is destroyed, then no search header is present', () => {
      const searchHeader = registerSearchHeader()

      searchHeader.destroy()

      expect(service.searchHeaderPresent()).toBe(false)
    })

    it('given two registered search headers, when one is destroyed, then a search header is still present', () => {
      const firstSearchHeader = registerSearchHeader()
      registerSearchHeader()

      firstSearchHeader.destroy()

      expect(service.searchHeaderPresent()).toBe(true)
    })

    it('given two registered search headers, when both are destroyed, then no search header is present', () => {
      const firstSearchHeader = registerSearchHeader()
      const secondSearchHeader = registerSearchHeader()

      firstSearchHeader.destroy()
      secondSearchHeader.destroy()

      expect(service.searchHeaderPresent()).toBe(false)
    })
  })

  describe('search results announcement request', () => {
    it('given no request, when the request is consumed, then it reports no request', () => {
      expect(service.consumeSearchResultsAnnouncementRequest()).toBe(false)
    })

    it('given a request, when the request is consumed, then it reports the request', () => {
      service.requestSearchResultsAnnouncement()

      expect(service.consumeSearchResultsAnnouncementRequest()).toBe(true)
    })

    it('given a consumed request, when the request is consumed again, then it reports no request', () => {
      service.requestSearchResultsAnnouncement()
      service.consumeSearchResultsAnnouncementRequest()

      expect(service.consumeSearchResultsAnnouncementRequest()).toBe(false)
    })

    it('given a request, when the request is cleared, then consuming it reports no request', () => {
      service.requestSearchResultsAnnouncement()

      service.clearSearchResultsAnnouncementRequest()

      expect(service.consumeSearchResultsAnnouncementRequest()).toBe(false)
    })

    it('given a search header that requested an announcement, when it is destroyed, then the request is dropped', () => {
      const searchHeader = registerSearchHeader()
      service.requestSearchResultsAnnouncement()

      searchHeader.destroy()

      expect(service.consumeSearchResultsAnnouncementRequest()).toBe(false)
    })
  })
})
