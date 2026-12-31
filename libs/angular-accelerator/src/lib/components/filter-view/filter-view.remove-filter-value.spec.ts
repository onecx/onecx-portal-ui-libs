import { TestBed } from '@angular/core/testing'
import { TranslateService } from '@ngx-translate/core'
import { createFilterView, filterColumn } from './filter-view-spec-support/filter-view-test-setup.spec-setup'
import type { FilterViewUnderTest } from './filter-view-spec-support/filter-view-test-setup.spec-setup'
import { FilterViewComponent } from './filter-view.component'
import { ColumnType } from '../../model/column-type.model'
import type { DataTableColumn } from '../../model/data-table-column.model'
import { DataViewStateService } from '../../services/data-view-state.service'

/** One column of every type the filter panel table can show a value of. */
function filterableColumns(): DataTableColumn[] {
  return [
    filterColumn('c1'),
    { id: 'cNumber', nameKey: 'NUMBER', columnType: ColumnType.NUMBER, filterable: true },
    { id: 'cStatus', nameKey: 'STATUS', columnType: ColumnType.TRANSLATION_KEY, filterable: true },
  ] as DataTableColumn[]
}

/**
 * The remove button of a filter row names that row. Its name has to carry the value the way the
 * data table shows it, otherwise a screen reader hears something other than what is on screen.
 */
describe('FilterViewComponent removeFilterValue (accessible name of a filter row)', () => {
  let view: FilterViewUnderTest
  let component: FilterViewComponent

  const row = (value: unknown, valueColumnId = 'c1') =>
    ({ id: 'r', valueColumnId, value }) as Parameters<FilterViewComponent['removeFilterValue']>[0]

  beforeEach(async () => {
    view = await createFilterView()
    component = view.fixture.componentInstance
    TestBed.inject(DataViewStateService).availableColumns.set(filterableColumns())
  })

  it('names a string and a number by the text the table shows', () => {
    expect(component.removeFilterValue(row('abc'))).toBe('abc')
    expect(component.removeFilterValue(row(42, 'cNumber'))).toBe('42')
  })

  it('names a boolean by the yes/no text instead of true or false', () => {
    expect(component.removeFilterValue(row(true))).toBe('OCX_FILTER_VIEW.FILTER_YES')
    expect(component.removeFilterValue(row(false))).toBe('OCX_FILTER_VIEW.FILTER_NO')
  })

  it('gives a row filtering for yes and one for no different names', () => {
    const names = [row(true), row(false)].map((r) => component.removeFilterValue(r))

    expect(new Set(names).size).toBe(2)
  })

  it('names a translation key column by its translated value, not by the raw key', () => {
    // ngx-translate resolves a translation once; after that it answers synchronously
    const translateService = TestBed.inject(TranslateService)
    translateService.setTranslation('en', { 'STATUS.ACTIVE': 'Active' })
    translateService.use('en')

    expect(component.removeFilterValue(row('STATUS.ACTIVE', 'cStatus'))).toBe('Active')
  })

  it('keeps the key of a translation that has none, so the name never turns empty', () => {
    expect(component.removeFilterValue(row('STATUS.UNKNOWN', 'cStatus'))).toBe('STATUS.UNKNOWN')
  })

  it('falls back to the key when a translation resolves to a nested object instead of text', () => {
    const translateService = TestBed.inject(TranslateService)
    translateService.setTranslation('en', { STATUS: { ACTIVE: 'Active' } })
    translateService.use('en')

    expect(component.removeFilterValue(row('STATUS', 'cStatus'))).toBe('STATUS')
  })

  it('returns undefined for a value that is not plain text, so a generic name is used', () => {
    expect(component.removeFilterValue(row({ a: 1 }))).toBeUndefined()
    expect(component.removeFilterValue(row(new Date()))).toBeUndefined()
    expect(component.removeFilterValue(row('  '))).toBeUndefined()
  })

  it('returns undefined for a row without a value at all', () => {
    expect(
      component.removeFilterValue({ id: 'r' } as Parameters<FilterViewComponent['removeFilterValue']>[0])
    ).toBeUndefined()
  })
})
