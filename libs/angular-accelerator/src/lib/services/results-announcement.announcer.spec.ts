import { LiveAnnouncer } from '@angular/cdk/a11y'
import { DestroyRef, EnvironmentInjector, createEnvironmentInjector, signal } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { TranslateService } from '@ngx-translate/core'
import { provideTranslateTestingService } from '@onecx/angular-testing'
import type { MockInstance } from 'vitest'
import { Filter, FilterType } from '../model/filter.model'
import {
  DisplayedResultsAnnouncer,
  DisplayedResultsState,
  ResultsAnnouncementService,
} from './results-announcement.service'

const ITEMS: unknown[] = [{ id: '1' }, { id: '2' }, { id: '3' }]
const NEW_ITEMS: unknown[] = [{ id: '4' }, { id: '5' }]
const NAME_FILTER: Filter = { columnId: 'name', value: 'alpha', filterType: FilterType.EQUALS }

function clientSideState(changes: Partial<DisplayedResultsState> = {}): DisplayedResultsState {
  return {
    items: ITEMS,
    filters: [],
    sortColumn: '',
    sortDirection: 'NONE',
    clientSideFiltering: true,
    clientSideSorting: true,
    ...changes,
  }
}

function serverSideState(changes: Partial<DisplayedResultsState> = {}): DisplayedResultsState {
  return clientSideState({ clientSideFiltering: false, clientSideSorting: false, ...changes })
}

/** The announcer collects the changes of one turn; the message is sent after the turn. */
function afterTheTurn(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve))
}

describe('DisplayedResultsAnnouncer', () => {
  const announceResults = signal<boolean | undefined>(undefined)
  let announce: MockInstance<LiveAnnouncer['announce']>
  let announcer: DisplayedResultsAnnouncer
  let searchHeader: EnvironmentInjector

  function registerSearchHeader(): ResultsAnnouncementService {
    const ownership = TestBed.inject(ResultsAnnouncementService)
    ownership.registerSearchHeader(searchHeader.get(DestroyRef))
    return ownership
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideTranslateTestingService({ en: { RESULTS: '{{results}} results', NO_RESULTS: 'Nothing found' } }),
      ],
    })
    TestBed.inject(TranslateService).use('en')
    announceResults.set(undefined)
    announce = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce').mockResolvedValue()
    searchHeader = createEnvironmentInjector([], TestBed.inject(EnvironmentInjector))
    announcer = TestBed.runInInjectionContext(
      () => new DisplayedResultsAnnouncer(announceResults, { results: 'RESULTS', noResults: 'NO_RESULTS' })
    )
    announcer.update(clientSideState(), 3)
  })

  afterEach(() => {
    searchHeader.destroy()
    announce.mockRestore()
  })

  describe('without a user action', () => {
    it('given the first rendering, when the turn ends, then nothing is announced', async () => {
      await afterTheTurn()

      expect(announce).not.toHaveBeenCalled()
    })

    it('given a rendering with equal filters and the same sorting and items, when the turn ends, then nothing is announced', async () => {
      announcer.update(clientSideState(), 3)
      await afterTheTurn()

      expect(announce).not.toHaveBeenCalled()
    })
  })

  describe('filter and sort changes', () => {
    it('given client-side filtering, when the filters change to 2 results, then "2 results" is announced once', async () => {
      announcer.update(clientSideState({ filters: [NAME_FILTER] }), 2)
      await afterTheTurn()

      expect(announce.mock.calls).toEqual([['2 results']])
    })

    it('given client-side filtering, when the filters change to no result, then the no results text is announced', async () => {
      announcer.update(clientSideState({ filters: [NAME_FILTER] }), 0)
      await afterTheTurn()

      expect(announce.mock.calls).toEqual([['Nothing found']])
    })

    it('given client-side sorting, when the sort column changes, then the count is announced once', async () => {
      announcer.update(clientSideState({ sortColumn: 'name' }), 3)
      await afterTheTurn()

      expect(announce.mock.calls).toEqual([['3 results']])
    })

    it('given client-side sorting, when the sort direction changes, then the count is announced once', async () => {
      announcer.update(clientSideState({ sortDirection: 'ASCENDING' }), 3)
      await afterTheTurn()

      expect(announce.mock.calls).toEqual([['3 results']])
    })

    it('given filters and sorting change in the same turn, when the turn ends, then only the final count is announced', async () => {
      announcer.update(clientSideState({ filters: [NAME_FILTER] }), 2)
      announcer.update(clientSideState({ filters: [NAME_FILTER], sortColumn: 'name' }), 1)
      await afterTheTurn()

      expect(announce.mock.calls).toEqual([['1 results']])
    })

    it('given a client-side filter change was announced, when new items arrive that are not to be announced, then nothing more is announced', async () => {
      announceResults.set(false)
      announcer.update(clientSideState({ filters: [NAME_FILTER] }), 2)
      await afterTheTurn()

      announcer.update(clientSideState({ filters: [NAME_FILTER], items: NEW_ITEMS }), 1)
      await afterTheTurn()

      expect(announce.mock.calls).toEqual([['2 results']])
    })

    it('given server-side filtering, when the filters change, then nothing is announced before new items arrive', async () => {
      announcer.update(serverSideState({ filters: [NAME_FILTER] }), 3)
      await afterTheTurn()

      expect(announce).not.toHaveBeenCalled()
    })

    it('given server-side sorting, when the sort column changes, then nothing is announced before new items arrive', async () => {
      announcer.update(serverSideState({ sortColumn: 'name' }), 3)
      await afterTheTurn()

      expect(announce).not.toHaveBeenCalled()
    })

    it('given a server-side filter change, when the new items arrive, then their count is announced once', async () => {
      announceResults.set(false)
      announcer.update(serverSideState({ filters: [NAME_FILTER] }), 3)

      announcer.update(serverSideState({ filters: [NAME_FILTER], items: NEW_ITEMS }), 2)
      await afterTheTurn()

      expect(announce.mock.calls).toEqual([['2 results']])
    })

    it('given the items of a server-side filter change were announced, when other items arrive later, then they are not announced as a filter result', async () => {
      announceResults.set(false)
      announcer.update(serverSideState({ filters: [NAME_FILTER] }), 3)
      announcer.update(serverSideState({ filters: [NAME_FILTER], items: NEW_ITEMS }), 2)
      await afterTheTurn()

      announcer.update(serverSideState({ filters: [NAME_FILTER], items: ITEMS }), 3)
      await afterTheTurn()

      expect(announce.mock.calls).toEqual([['2 results']])
    })

    it('given server-side filtering, when new items and new filters arrive together, then the count is announced', async () => {
      announcer.update(serverSideState({ filters: [NAME_FILTER], items: NEW_ITEMS }), 2)
      await afterTheTurn()

      expect(announce.mock.calls).toEqual([['2 results']])
    })
  })

  describe('new items', () => {
    it('given no search header and no announceResults setting, when new items arrive, then their count is announced', async () => {
      announcer.update(clientSideState({ items: NEW_ITEMS }), 2)
      await afterTheTurn()

      expect(announce.mock.calls).toEqual([['2 results']])
    })

    it('given a search header and no announceResults setting, when new items arrive, then nothing is announced', async () => {
      registerSearchHeader()

      announcer.update(clientSideState({ items: NEW_ITEMS }), 2)
      await afterTheTurn()

      expect(announce).not.toHaveBeenCalled()
    })

    it('given a search header that requested an announcement, when new items arrive, then their count is announced once', async () => {
      registerSearchHeader().requestSearchResultsAnnouncement()

      announcer.update(clientSideState({ items: NEW_ITEMS }), 2)
      await afterTheTurn()

      expect(announce.mock.calls).toEqual([['2 results']])
    })

    it('given a search header and announceResults true, when new items arrive, then their count is announced', async () => {
      registerSearchHeader()
      announceResults.set(true)

      announcer.update(clientSideState({ items: NEW_ITEMS }), 2)
      await afterTheTurn()

      expect(announce.mock.calls).toEqual([['2 results']])
    })

    it('given no search header and announceResults false, when new items arrive twice, then nothing is announced', async () => {
      announceResults.set(false)

      announcer.update(clientSideState({ items: NEW_ITEMS }), 2)
      announcer.update(clientSideState({ items: ITEMS }), 3)
      await afterTheTurn()

      expect(announce).not.toHaveBeenCalled()
    })
  })
})
