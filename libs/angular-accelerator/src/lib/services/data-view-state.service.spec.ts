import { Injectable, inject } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { DataViewStateService } from './data-view-state.service'
import { resetWarnedActionIds } from '../utils/row-action-label.utils'
import type { DataAction } from '../model/data-action'

/**
 * Builds an action without a `labelKey`.
 *
 * v9 made `DataAction.labelKey` required, so an action that has none is no longer something an application can
 * write — but the warning it triggers has to keep working for v7/v8 consumers and for untyped arrays, which is what
 * these fixtures stand in for. The cast sits here so the reason is stated once instead of at every call site.
 */
const actionWithoutLabelKey = (action: Omit<DataAction, 'labelKey'>): DataAction => action as DataAction

/**
 * Wraps the shared state the same way the data views do, so that several wrappers can be
 * created against one service instance.
 */
@Injectable()
class DataViewHarness {
  state = inject(DataViewStateService)
}

describe('DataViewStateService', () => {
  let warnSpy: jest.SpyInstance

  beforeEach(() => {
    resetWarnedActionIds()
    warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => undefined)
    TestBed.configureTestingModule({ providers: [DataViewStateService, DataViewHarness] })
  })

  afterEach(() => {
    warnSpy.mockRestore()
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

  it('should warn about an action without labelKey as soon as it is set', () => {
    const harness = TestBed.inject(DataViewHarness)

    harness.state.additionalActions.set([actionWithoutLabelKey({ id: 'a', permission: 'P' })])
    TestBed.flushEffects()

    expect(warnSpy).toHaveBeenCalledTimes(1)
    expect(warnSpy.mock.calls[0][0]).toContain('"a"')
  })

  it('should stay quiet while all actions have a labelKey', () => {
    const harness = TestBed.inject(DataViewHarness)

    harness.state.additionalActions.set([{ id: 'a', labelKey: 'KEY', permission: 'P' }])
    TestBed.flushEffects()

    expect(warnSpy).not.toHaveBeenCalled()
  })

  it('should warn only once per action even when several views share the state', () => {
    const first = TestBed.inject(DataViewHarness)
    const second = TestBed.inject(DataViewHarness)

    first.state.additionalActions.set([actionWithoutLabelKey({ id: 'a', permission: 'P' })])
    TestBed.flushEffects()
    second.state.additionalActions.set([actionWithoutLabelKey({ id: 'a', permission: 'P' })])
    TestBed.flushEffects()

    expect(warnSpy).toHaveBeenCalledTimes(1)
  })
})
