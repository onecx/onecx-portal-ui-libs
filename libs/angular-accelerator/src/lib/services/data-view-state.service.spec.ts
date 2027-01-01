import { Injectable, inject } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { DataViewStateService } from './data-view-state.service'
import { resetWarnedActionIds } from '../utils/row-action-label.utils'

/**
 * Wraps the shared state the same way the data views do, so that several wrappers can be
 * created against one service instance.
 */
@Injectable()
class DataViewHarness {
  state = inject(DataViewStateService)
}

describe('DataViewStateService', () => {
  beforeEach(() => {
    resetWarnedActionIds()
    TestBed.configureTestingModule({ providers: [DataViewStateService, DataViewHarness] })
  })

  afterEach(() => {
    resetWarnedActionIds()
  })

  it('should expose the defaults of every signal', () => {
    const service = TestBed.inject(DataViewStateService)

    expect(service.layout()).toBe('grid')
    expect(service.activeColumnGroupKey()).toBeUndefined()
    expect(service.availableColumns()).toEqual([])
    expect(service.columns()).toEqual([])
    expect(service.actionColumnConfigFrozen()).toBe(false)
    expect(service.actionColumnConfigPosition()).toBe('right')
    expect(service.data()).toEqual([])
    expect(service.additionalActions()).toEqual([])
    expect(service.sortColumn()).toBe('')
    expect(service.filters()).toEqual([])
    expect(service.selectedRows()).toEqual([])
    expect(service.expandedRows()).toEqual([])
    expect(service.activePage()).toBe(0)
    expect(service.pageSize()).toBe(10)
    expect(service.listGridPaginator()).toBe(true)
    expect(service.tablePaginator()).toBe(true)
  })
})
