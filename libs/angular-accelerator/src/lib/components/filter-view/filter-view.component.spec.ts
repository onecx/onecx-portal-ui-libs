import { ComponentFixture, TestBed } from '@angular/core/testing'
import { CommonModule } from '@angular/common'
import { FormsModule } from '@angular/forms'
import { TranslateModule, TranslateService } from '@ngx-translate/core'
import {
  ensureIntersectionObserverMockExists,
  expectNoAxeViolations,
  provideTranslateTestingService,
} from '@onecx/angular-testing'
import { FilterViewComponent } from './filter-view.component'
import { AddFilterDialogComponent } from './add-filter-dialog/add-filter-dialog.component'
import type { DataTableColumn } from '../../model/data-table-column.model'
import { ColumnType } from '../../model/column-type.model'
import { DataViewStateService } from '../../services/data-view-state.service'
import { PortalDialogService } from '../../services/portal-dialog.service'
import type { Filter } from '../../model/filter.model'
import { FilterType } from '../../model/filter.model'
import { of, Subject, take } from 'rxjs'
import { ButtonModule } from '@openng/optimus-ui/button'
import { PopoverModule } from '@openng/optimus-ui/popover'
import { TooltipModule } from '@openng/optimus-ui/tooltip'
import { LiveAnnouncer } from '@angular/cdk/a11y'
import { provideUserServiceMock, UserServiceMock } from '@onecx/angular-integration-interface/mocks'
import { HAS_PERMISSION_CHECKER } from '@onecx/angular-utils'
import { provideRouter } from '@angular/router'
import { BrowserAnimationsModule } from '@angular/platform-browser/animations'
import { AngularAcceleratorModule } from '../../angular-accelerator.module'
import { AngularAcceleratorOptimusModule } from '../../angular-accelerator-optimus.module'

ensureIntersectionObserverMockExists()

const makeColumn = (overrides: Partial<DataTableColumn> = {}): DataTableColumn =>
  ({
    id: overrides.id ?? 'id',
    nameKey: overrides.nameKey ?? 'nameKey',
    columnType: overrides.columnType ?? ColumnType.STRING,
    filterable: overrides.filterable ?? true,
    predefinedGroupKeys: overrides.predefinedGroupKeys,
    dateFormat: overrides.dateFormat,
    filterType: overrides.filterType,
  }) as DataTableColumn

describe('FilterViewComponent (class logic)', () => {
  let fixture: ComponentFixture<FilterViewComponent>
  let component: FilterViewComponent
  let stateService: DataViewStateService
  let portalDialogService: jest.Mocked<PortalDialogService>
  const panelMock = {
    toggle: jest.fn(),
  } as any

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [FilterViewComponent],
      imports: [CommonModule, FormsModule, TranslateModule.forRoot(), ButtonModule, PopoverModule, TooltipModule],
      providers: [
        provideTranslateTestingService({}),
        DataViewStateService,
        {
          provide: PortalDialogService,
          useValue: { openDialog: jest.fn().mockReturnValue(of(null)) },
        },
      ],
    }).compileComponents()

    portalDialogService = TestBed.inject(PortalDialogService) as jest.Mocked<PortalDialogService>

    fixture = TestBed.createComponent(FilterViewComponent)
    component = fixture.componentInstance

    // Minimal stubs to avoid accessing real Optimus components
    ;(component as any).manageButton = () => {
      return {
        el: {
          nativeElement: {
            firstChild: {
              focus: jest.fn(),
            },
          },
        },
      } as any
    }
    ;(component as any).panel = () => {
      return panelMock
    }
    stateService = TestBed.inject(DataViewStateService)
  })

  it('should have no axe violations', async () => {
    fixture.detectChanges()
    await expectNoAxeViolations(fixture.nativeElement)
  })

  it('should default the panel title heading level to 2 and clamp configured levels', () => {
    expect((component as any).panelTitleLevel()).toBe(2)
    fixture.componentRef.setInput('panelTitleHeadingLevel', 4)
    expect((component as any).panelTitleLevel()).toBe(4)
    fixture.componentRef.setInput('panelTitleHeadingLevel', 9)
    expect((component as any).panelTitleLevel()).toBe(6)
  })

  it('should initialize columnFilterDataRows and display filters from service', () => {
    fixture.componentRef.setInput('columns', [
      makeColumn({ id: 'c1', nameKey: 'C1' }),
      makeColumn({ id: 'c2', nameKey: 'C2' }),
    ])
    fixture.componentRef.setInput('filters', [
      { columnId: 'c2', value: 'v2' } as Filter,
      { columnId: 'c1', value: 'v1' } as Filter,
      { columnId: 'missing', value: 'ignored' } as Filter,
    ])

    fixture.detectChanges()

    const rows = component.columnFilterDataRows

    expect((rows() as any[]).map((r) => (r as any).valueColumnId)).toEqual(['c1', 'c2'])
    expect(rows().map((r) => r.column)).toEqual(['C1', 'C2'])
  })

  it('should map template accessors (_filterViewChipContent, _filterViewShowMoreChip, _filterViewNoSelection)', () => {
    component.filterViewNoSelection.set(undefined)
    component.filterViewChipContent.set(undefined)
    component.filterViewShowMoreChip.set(undefined)

    expect(component.filterViewNoSelection()).toBeUndefined()
    expect(component.filterViewChipContent()).toBeUndefined()
    expect(component.filterViewShowMoreChip()).toBeUndefined()
  })

  it('should map input templates by type in templates setter', () => {
    const noSelectionTemplate = {} as any
    const chipContentTemplate = {} as any
    const showMoreTemplate = {} as any

    const templates = [
      { getType: () => 'filterViewNoSelection', template: noSelectionTemplate },
      { getType: () => 'filterViewChipContent', template: chipContentTemplate },
      { getType: () => 'filterViewShowMoreChip', template: showMoreTemplate },
      { getType: () => 'ignored', template: {} },
    ] as any

    fixture.componentRef.setInput('templates', templates)
    fixture.detectChanges()

    expect(component.filterViewNoSelection()).toBe(noSelectionTemplate)
    expect(component.filterViewChipContent()).toBe(chipContentTemplate)
    expect(component.filterViewShowMoreChip()).toBe(showMoreTemplate)
  })
  // The Object.prototype-collision regression test moved to filter-view.template-dispatch.spec.ts.

  it('should reset filters by calling service setFilters when onResetFilersClick is called', () => {
    const setFiltersSpy = jest.spyOn(stateService.filters, 'set')

    stateService.filters.set([{ columnId: 'c1', value: 'v1' } as Filter])
    fixture.detectChanges()

    component.onResetFilersClick()
    fixture.detectChanges()

    expect(setFiltersSpy).toHaveBeenCalledWith([])
    expect(component.stateService.filters()).toEqual([])
  })

  it('should remove a chip by value by calling service setFilters when onChipRemove is called', () => {
    const setFiltersSpy = jest.spyOn(stateService.filters, 'set')

    fixture.componentRef.setInput('filters', [
      { columnId: 'c1', value: 'keep' } as Filter,
      { columnId: 'c2', value: 'remove' } as Filter,
    ])
    fixture.detectChanges()

    component.onChipRemove({ columnId: 'c2', value: 'remove' } as Filter)
    fixture.detectChanges()

    expect(component.stateService.filters()).toEqual([{ columnId: 'c1', value: 'keep' }])
    expect(setFiltersSpy).toHaveBeenCalledWith([{ columnId: 'c1', value: 'keep' }])
  })

  it('should delete filter by row valueColumnId/value by calling service setFilters when onFilterDelete is called', () => {
    const setFiltersSpy = jest.spyOn(stateService.filters, 'set')

    fixture.componentRef.setInput('filters', [
      { columnId: 'c1', value: 'keep' } as Filter,
      { columnId: 'c2', value: 'remove' } as Filter,
    ])
    fixture.detectChanges()

    component.onFilterDelete({ id: 'row', valueColumnId: 'c2', value: 'remove' } as any)
    fixture.detectChanges()

    expect(component.stateService.filters()).toEqual([{ columnId: 'c1', value: 'keep' }])
    expect(setFiltersSpy).toHaveBeenCalledWith([{ columnId: 'c1', value: 'keep' }])
  })

  describe('removeFilterValue (accessible name of the remove button)', () => {
    beforeEach(() => {
      fixture.componentRef.setInput('columns', [
        makeColumn({ id: 'c-string', columnType: ColumnType.STRING }),
        makeColumn({ id: 'c-number', columnType: ColumnType.NUMBER }),
      ])
    })

    const removeFilterValueOf = (columnId: string, value: unknown) =>
      component.removeFilterValue({ id: 'r', valueColumnId: columnId, value } as any)

    it('should return printable strings and numbers', () => {
      expect(removeFilterValueOf('c-string', 'abc')).toBe('abc')
      expect(removeFilterValueOf('c-number', 42)).toBe('42')
    })

    it('should return undefined for values that are not plain text so the generic name is used', () => {
      expect(removeFilterValueOf('c-string', true)).toBeUndefined()
      expect(removeFilterValueOf('c-string', { a: 1 })).toBeUndefined()
      expect(removeFilterValueOf('c-string', new Date())).toBeUndefined()
      expect(removeFilterValueOf('c-string', '  ')).toBeUndefined()
      expect(component.removeFilterValue({ id: 'r' } as any)).toBeUndefined()
    })

    it('should return undefined for a translation key column so the raw key cannot leak into the name', () => {
      fixture.componentRef.setInput('columns', [makeColumn({ id: 'c-key', columnType: ColumnType.TRANSLATION_KEY })])

      expect(removeFilterValueOf('c-key', 'STATUS.ACTIVE')).toBeUndefined()
    })

    it('should return undefined for a relative date column whose value is not plain text', () => {
      fixture.componentRef.setInput('columns', [makeColumn({ id: 'c-relative', columnType: ColumnType.RELATIVE_DATE })])

      expect(removeFilterValueOf('c-relative', 7)).toBeUndefined()
    })

    it('should format a number column value like the number pipe of the current locale', () => {
      expect(removeFilterValueOf('c-number', 1234.5)).toBe('1,234.5')
    })

    it('should return undefined for a number column whose value is not a number', () => {
      expect(removeFilterValueOf('c-number', 'not-a-number')).toBeUndefined()
      expect(removeFilterValueOf('c-number', null)).toBeUndefined()
    })

    it('should format a date column value like the formatted cell', () => {
      const column = makeColumn({ id: 'c-date', columnType: ColumnType.DATE, dateFormat: 'yyyy-MM-dd' })
      fixture.componentRef.setInput('columns', [column])

      expect(removeFilterValueOf('c-date', '2024-05-17T12:00:00.000Z')).toBe('2024-05-17')
    })

    it('should format a numeric timestamp of a date column like the date pipe of the cell', () => {
      const column = makeColumn({ id: 'c-date', columnType: ColumnType.DATE, dateFormat: 'yyyy-MM-dd' })
      fixture.componentRef.setInput('columns', [column])

      expect(removeFilterValueOf('c-date', Date.UTC(2024, 4, 17, 12))).toBe('2024-05-17')
    })

    it('should return undefined for a date column whose value is not a parsable date', () => {
      const column = makeColumn({ id: 'c-date', columnType: ColumnType.DATE, dateFormat: 'yyyy-MM-dd' })
      fixture.componentRef.setInput('columns', [column])

      expect(removeFilterValueOf('c-date', 'not-a-date')).toBeUndefined()
      expect(removeFilterValueOf('c-date', true)).toBeUndefined()
    })

    it('should return undefined when the row does not reference a known column', () => {
      expect(removeFilterValueOf('unknown-column', 'abc')).toBeUndefined()
    })
  })

  describe('removeFilterValueKey (accessible name fallback of the remove button)', () => {
    it('should return the raw key of a translation key column value so two values stay distinguishable', () => {
      fixture.componentRef.setInput('columns', [makeColumn({ id: 'c-key', columnType: ColumnType.TRANSLATION_KEY })])

      expect(component.removeFilterValueKey({ id: 'r', valueColumnId: 'c-key', value: 'STATUS.ACTIVE' } as any)).toBe(
        'STATUS.ACTIVE'
      )
      expect(component.removeFilterValueKey({ id: 'r', valueColumnId: 'c-key', value: 'STATUS.INACTIVE' } as any)).toBe(
        'STATUS.INACTIVE'
      )
    })

    it('should return FILTER_YES / FILTER_NO for an IS_NOT_EMPTY filter', () => {
      fixture.componentRef.setInput('columns', [
        makeColumn({ id: 'c-bool', columnType: ColumnType.STRING, filterType: FilterType.IS_NOT_EMPTY }),
      ])

      expect(component.removeFilterValueKey({ id: 'r', valueColumnId: 'c-bool', value: true } as any)).toBe(
        'OCX_FILTER_VIEW.FILTER_YES'
      )
      expect(component.removeFilterValueKey({ id: 'r', valueColumnId: 'c-bool', value: false } as any)).toBe(
        'OCX_FILTER_VIEW.FILTER_NO'
      )
    })

    it('should return undefined when the value has no name so the column name is used', () => {
      fixture.componentRef.setInput('columns', [
        makeColumn({ id: 'c-relative', columnType: ColumnType.RELATIVE_DATE }),
        makeColumn({ id: 'c-string', columnType: ColumnType.STRING }),
      ])

      expect(component.removeFilterValueKey({ id: 'r', valueColumnId: 'c-relative', value: 7 } as any)).toBeUndefined()
      expect(component.removeFilterValueKey({ id: 'r', valueColumnId: 'c-string', value: 42 } as any)).toBeUndefined()
      expect(component.removeFilterValueKey({ id: 'r', valueColumnId: 'unknown', value: 'x' } as any)).toBeUndefined()
    })
  })

  it('should open the add filter dialog via PortalDialogService in onAddFilter', async () => {
    stateService.availableColumns.set([makeColumn({ id: 'c2', nameKey: 'C2' })])
    stateService.data.set([{ c2: 'v' }] as any)
    stateService.filters.set([])

    component.onAddFilter('c2')
    // onAddFilter resolves the closeAriaLabel translation before opening, so let the microtask settle.
    await Promise.resolve()

    const openDialogSpy = portalDialogService.openDialog as jest.Mock
    expect(openDialogSpy).toHaveBeenCalledTimes(1)
    const [title, componentOrMessage, primary, secondary, extras] = openDialogSpy.mock.calls[0]
    expect(title).toBe('OCX_FILTER_VIEW.ADD_FILTER.DIALOG.TITLE')
    expect((componentOrMessage as any).type).toBe(AddFilterDialogComponent)
    expect((componentOrMessage as any).inputs.preselectColumnId).toBe('c2')
    expect(primary).toBe('OCX_FILTER_VIEW.ADD_FILTER.DIALOG.CONFIRM_BUTTON')
    expect(secondary).toBe('OCX_FILTER_VIEW.ADD_FILTER.DIALOG.CANCEL_BUTTON')
    // Dialog is capped to the viewport and restores focus to the triggering control.
    expect(extras).toEqual(
      expect.objectContaining({
        width: 'min(350px, 90vw)',
        onCloseFocus: 'initiator',
      })
    )
  })

  it('should pass the triggering element as initiatorRef so focus is restored after close', async () => {
    stateService.availableColumns.set([makeColumn({ id: 'c2', nameKey: 'C2' })])
    stateService.data.set([{ c2: 'v' }] as any)
    stateService.filters.set([])

    const initiatorElement = { id: 'ocxFilterViewAddFilter' } as unknown as HTMLElement
    component.onAddFilter('c2', { currentTarget: initiatorElement } as unknown as Event)
    await Promise.resolve()

    const [, , , , extras] = (portalDialogService.openDialog as jest.Mock).mock.calls[0]
    expect(extras).toEqual(expect.objectContaining({ initiatorRef: initiatorElement, onCloseFocus: 'initiator' }))
  })

  it('should only apply filters when the primary (confirm) button is clicked, not on cancel/X', async () => {
    stateService.availableColumns.set([makeColumn({ id: 'c2', nameKey: 'C2' })])
    stateService.data.set([{ c2: 'v' }] as any)
    stateService.filters.set([])

    // Simulate the dialog being closed via the secondary (cancel) button or the
    // X/Escape, carrying a non-empty result (the dialog pre-selects existing
    // values). No filter must be applied.
    ;(portalDialogService.openDialog as jest.Mock).mockReturnValueOnce(
      of({ button: 'secondary', result: [{ columnId: 'c2', value: 'v', filterType: FilterType.EQUALS }] })
    )
    component.onAddFilter('c2')
    await Promise.resolve()

    expect(stateService.filters()).toEqual([])
  })

  it('should apply the dialog result when the primary (confirm) button is clicked', async () => {
    stateService.availableColumns.set([makeColumn({ id: 'c2', nameKey: 'C2' })])
    stateService.data.set([{ c2: 'v' }] as any)
    stateService.filters.set([])

    ;(portalDialogService.openDialog as jest.Mock).mockReturnValueOnce(
      of({ button: 'primary', result: [{ columnId: 'c2', value: 'v', filterType: FilterType.EQUALS }] })
    )
    component.onAddFilter('c2')
    await Promise.resolve()

    expect(stateService.filters()).toEqual([{ columnId: 'c2', value: 'v', filterType: FilterType.EQUALS }])
  })

  it('should not apply filters when the primary button is clicked with an empty result', async () => {
    stateService.availableColumns.set([makeColumn({ id: 'c2', nameKey: 'C2' })])
    stateService.data.set([{ c2: 'v' }] as any)
    stateService.filters.set([{ columnId: 'c2', value: 'existing', filterType: FilterType.EQUALS }])

    ;(portalDialogService.openDialog as jest.Mock).mockReturnValueOnce(of({ button: 'primary', result: [] }))
    component.onAddFilter('c2')
    await Promise.resolve()

    // Confirming with no selected value leaves the existing filters untouched.
    expect(stateService.filters()).toEqual([{ columnId: 'c2', value: 'existing', filterType: FilterType.EQUALS }])
  })

  it('should only pass filterable columns to the add filter dialog', async () => {
    stateService.availableColumns.set([
      makeColumn({ id: 'c1', nameKey: 'C1', filterable: false }),
      makeColumn({ id: 'c2', nameKey: 'C2' }),
    ])
    stateService.data.set([{ c2: 'v' }] as any)
    stateService.filters.set([])

    component.onAddFilter()
    await Promise.resolve()

    const openDialogSpy = portalDialogService.openDialog as jest.Mock
    expect(openDialogSpy).toHaveBeenCalledTimes(1)
    const [, componentOrMessage] = openDialogSpy.mock.calls[0]
    expect((componentOrMessage as any).inputs.columns.map((column: DataTableColumn) => column.id)).toEqual(['c2'])
  })

  it('should not open the add filter dialog when no column is filterable', async () => {
    stateService.availableColumns.set([makeColumn({ id: 'c1', nameKey: 'C1', filterable: false })])
    stateService.data.set([{ c1: 'v' }] as any)
    stateService.filters.set([])

    component.onAddFilter()
    await Promise.resolve()

    const openDialogSpy = portalDialogService.openDialog as jest.Mock
    expect(openDialogSpy).not.toHaveBeenCalled()
  })

  it('should not open the add filter dialog when the component is destroyed before the translation resolves', () => {
    const translations = new Subject<string>()
    jest.spyOn(TestBed.inject(TranslateService), 'get').mockReturnValue(translations)
    stateService.availableColumns.set([makeColumn({ id: 'c2', nameKey: 'C2' })])
    stateService.data.set([{ c2: 'v' }] as any)

    component.onAddFilter('c2')
    fixture.destroy()
    translations.next('close')

    expect(portalDialogService.openDialog).not.toHaveBeenCalled()
  })

  it('should not apply the dialog result when the component is destroyed before the dialog closes', () => {
    stateService.availableColumns.set([makeColumn({ id: 'c2', nameKey: 'C2' })])
    stateService.data.set([{ c2: 'v' }] as any)
    stateService.filters.set([])

    // Simulate an open dialog that emits its state only after the component is destroyed.
    const dialogClose = new Subject<{ button: string; result: Filter[] }>()
    ;(portalDialogService.openDialog as jest.Mock).mockReturnValueOnce(dialogClose)

    component.onAddFilter('c2')
    fixture.destroy()
    dialogClose.next({ button: 'primary', result: [{ columnId: 'c2', value: 'v', filterType: FilterType.EQUALS }] })

    expect(stateService.filters()).toEqual([])
  })

  it('should replace the whole filter set of the added column on applyFilters', () => {
    stateService.filters.set([
      { columnId: 'c1', value: 'old', filterType: FilterType.EQUALS } as Filter,
      { columnId: 'c1', value: 'keepNotEmpty', filterType: FilterType.IS_NOT_EMPTY } as Filter,
      { columnId: 'c2', value: 'other' } as Filter,
    ])

    component.applyFilters([
      { columnId: 'c1', value: 'a', filterType: FilterType.EQUALS } as Filter,
      { columnId: 'c1', value: 'b', filterType: FilterType.EQUALS } as Filter,
    ])

    const result = stateService.filters()
    // the column's previous filters are replaced outright by the dialog's output
    const c1 = result.filter((f) => f.columnId === 'c1')
    expect(c1.map((f) => f.value)).toEqual(['a', 'b'])
    // the previous IS_NOT_EMPTY filter of the column is not kept
    expect(result.some((f) => f.columnId === 'c1' && f.filterType === FilterType.IS_NOT_EMPTY)).toBe(false)
    // other columns are untouched
    expect(result.some((f) => f.columnId === 'c2' && f.value === 'other')).toBe(true)
  })

  it('should replace an existing IS_NOT_EMPTY filter of the added column on applyFilters', () => {
    stateService.filters.set([
      { columnId: 'c1', value: true, filterType: FilterType.IS_NOT_EMPTY } as Filter,
      { columnId: 'c2', value: 'other' } as Filter,
    ])

    component.applyFilters([{ columnId: 'c1', value: false, filterType: FilterType.IS_NOT_EMPTY } as Filter])

    const result = stateService.filters()
    // the previous IS_NOT_EMPTY filter of the column is replaced, not duplicated
    const c1NotEmpty = result.filter((f) => f.columnId === 'c1' && f.filterType === FilterType.IS_NOT_EMPTY)
    expect(c1NotEmpty.map((f) => f.value)).toEqual([false])
    // other columns are untouched
    expect(result.some((f) => f.columnId === 'c2' && f.value === 'other')).toBe(true)
  })

  it('should focus trigger when trigger id is ocxFilterViewShowMore', () => {
    const focusSpy = jest.fn()
    component.trigger.set({ id: 'ocxFilterViewShowMore', focus: focusSpy } as any)

    component.focusTrigger()

    expect(focusSpy).toHaveBeenCalled()
  })

  it('should toggle panel and set trigger in showPanel', () => {
    const event = { srcElement: { id: 'x' } } as any

    component.showPanel(event)
    fixture.detectChanges()

    expect(component.trigger()).toBe(event.srcElement)
    expect(panelMock.toggle).toHaveBeenCalledWith(event)
  })

  it('should expose helpers: getColumnForFilter, getColumn, resolveFieldData, row mapping helpers', () => {
    const cols = [makeColumn({ id: 'c1' }), makeColumn({ id: 'c2' })]

    expect(component.getColumnForFilter({ columnId: 'c2', value: 'v' } as Filter, cols)).toBe(cols[1])
    expect(component.getColumn('c1', cols)).toBe(cols[0])

    const obj = { a: { b: 1 } }
    expect(component.resolveFieldData(obj, 'a.b')).toBe(1)

    expect(component.getRowObjectFromFiterData({ columnId: 'c2', value: 123 } as Filter)).toEqual({ c2: 123 })

    expect(component.getRowForValueColumn({ id: 'row', valueColumnId: 'c1', value: 'x' } as any)).toEqual({
      id: 'row',
      c1: 'x',
    })
  })

  it('should compute templates in columns setter (tableTemplates$)', (done) => {
    fixture.componentRef.setInput('columns', [makeColumn({ id: 'c1', columnType: ColumnType.STRING })])
    fixture.componentRef.setInput('templates', undefined)

    fixture.detectChanges()

    const table$ = component.tableTemplates$

    if (!table$) {
      done(new Error('Expected tableTemplates$ to be defined after setting columns'))
      return
    }

    table$.pipe(take(1)).subscribe({
      next: (value) => {
        expect(Object.keys(value).sort()).toEqual(['actions', 'c1', 'column', 'value'].sort())
        expect(value['c1']).toBeDefined()
        done()
      },
    })
  })

  it('should compute templates in columns setter (chipTemplates$)', (done) => {
    fixture.componentRef.setInput('columns', [makeColumn({ id: 'c1', columnType: ColumnType.STRING })])
    fixture.componentRef.setInput('templates', undefined)

    fixture.detectChanges()

    const chip$ = component.chipTemplates$

    if (!chip$) {
      done(new Error('Expected chipTemplates$ to be defined after setting columns'))
      return
    }

    chip$.pipe(take(1)).subscribe({
      next: (value) => {
        expect(value['c1']).toBeDefined()
        done()
      },
    })
  })

  describe('[a11y] - filter', () => {
    it('does not announce filter changes inside a data view, where the data component announces the result count', async () => {
      const announceSpy = jest.spyOn(TestBed.inject(LiveAnnouncer), 'announce').mockResolvedValue()

      component.filters = []
      fixture.detectChanges()
      component.filters = [{ columnId: 'c1', filterType: FilterType.EQUALS, value: 'v1' } as Filter]
      fixture.detectChanges()
      await fixture.whenStable()

      expect(announceSpy).not.toHaveBeenCalled()
    })
  })
})

describe('FilterViewComponent (standalone announcements)', () => {
  let fixture: ComponentFixture<FilterViewComponent>
  let component: FilterViewComponent
  let translateService: TranslateService
  let announceSpy: jest.SpyInstance

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [FilterViewComponent],
      imports: [CommonModule, FormsModule, TranslateModule.forRoot(), ButtonModule, PopoverModule, TooltipModule],
      providers: [
        provideTranslateTestingService({}),
        { provide: PortalDialogService, useValue: { openDialog: jest.fn().mockReturnValue(of(null)) } },
      ],
    }).compileComponents()

    translateService = TestBed.inject(TranslateService)
    announceSpy = jest.spyOn(TestBed.inject(LiveAnnouncer), 'announce').mockResolvedValue()
    fixture = TestBed.createComponent(FilterViewComponent)
    component = fixture.componentInstance
    component.filters = [{ columnId: 'c1', filterType: FilterType.EQUALS, value: 'v1' } as Filter]
    fixture.detectChanges()
    await fixture.whenStable()
  })

  it('does not announce the initial filters at page load', () => {
    expect(announceSpy).not.toHaveBeenCalled()
  })

  it('announces NO_FILTERS once when the filters are cleared', async () => {
    jest.spyOn(translateService, 'get').mockReturnValue(of('no-filters'))

    component.filters = []
    fixture.detectChanges()
    await fixture.whenStable()

    expect(translateService.get).toHaveBeenCalledWith('OCX_FILTER_VIEW.NO_FILTERS')
    expect(announceSpy).toHaveBeenCalledTimes(1)
    expect(announceSpy).toHaveBeenCalledWith('no-filters')
  })

  it('announces SELECTED_FILTERS_COUNT once when a filter is added', async () => {
    jest.spyOn(translateService, 'get').mockReturnValue(of('two-filters'))

    component.filters = [
      { columnId: 'c1', filterType: FilterType.EQUALS, value: 'v1' } as Filter,
      { columnId: 'c2', filterType: FilterType.EQUALS, value: 'v2' } as Filter,
    ]
    fixture.detectChanges()
    await fixture.whenStable()

    expect(translateService.get).toHaveBeenCalledWith('OCX_FILTER_VIEW.SELECTED_FILTERS_COUNT', { results: 2 })
    expect(announceSpy).toHaveBeenCalledTimes(1)
    expect(announceSpy).toHaveBeenCalledWith('two-filters')
  })
})

describe('FilterViewComponent (rendered remove buttons)', () => {
  let fixture: ComponentFixture<FilterViewComponent>
  let component: FilterViewComponent
  let stateService: DataViewStateService
  let translateService: TranslateService

  const TRANSLATIONS = {
    en: {
      OCX_FILTER_VIEW: {
        TABLE: {
          REMOVE_FILTER_TITLE: 'Remove filter',
          REMOVE_FILTER_ARIA_LABEL: 'Remove filter',
          REMOVE_FILTER_COLUMN_ARIA_LABEL: 'Remove filter: {{column}}',
          REMOVE_FILTER_ROW_ARIA_LABEL: 'Remove filter: {{column}}: {{value}}',
        },
        FILTER_YES: 'Yes',
        FILTER_NO: 'No',
      },
      STATUS: { ACTIVE: 'Status active', INACTIVE: 'Status inactive' },
      STATUS_ACTIVE: 'Status active',
      STATUS_INACTIVE: 'Status inactive',
    },
  }

  const removeButtons = (): HTMLElement[] =>
    Array.from(document.body.querySelectorAll('ocx-data-table button[icon="pi pi-trash"]')) as HTMLElement[]

  /**
   * Opens the filter panel. The popover panel content only renders after the debounced cell templates
   * resolve, so the panel is opened once the trigger and templates have settled, then re-rendered.
   */
  const openPanelAndRender = async () => {
    fixture.detectChanges()
    await new Promise((resolve) => setTimeout(resolve, 150))
    await fixture.whenStable()
    fixture.detectChanges()
    component.showPanel({ srcElement: {} } as any)
    fixture.detectChanges()
    await new Promise((resolve) => setTimeout(resolve, 150))
    await fixture.whenStable()
    fixture.detectChanges()
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AngularAcceleratorModule, AngularAcceleratorOptimusModule, BrowserAnimationsModule],
      providers: [
        provideTranslateTestingService(TRANSLATIONS),
        provideUserServiceMock(),
        provideRouter([{ path: '**', component: FilterViewComponent }]),
        { provide: HAS_PERMISSION_CHECKER, useExisting: UserServiceMock },
        DataViewStateService,
        { provide: PortalDialogService, useValue: { openDialog: jest.fn().mockReturnValue(of(null)) } },
      ],
    }).compileComponents()

    translateService = TestBed.inject(TranslateService)
    translateService.use('en')
    stateService = TestBed.inject(DataViewStateService)
    fixture = TestBed.createComponent(FilterViewComponent)
    component = fixture.componentInstance
  })

  it('should give two filters on a translation key column different values distinguishable remove buttons', async () => {
    fixture.componentRef.setInput('columns', [
      makeColumn({ id: 'status', nameKey: 'Status', columnType: ColumnType.TRANSLATION_KEY }),
    ])
    stateService.filters.set([
      { columnId: 'status', value: 'STATUS.ACTIVE' } as Filter,
      { columnId: 'status', value: 'STATUS.INACTIVE' } as Filter,
    ])
    fixture.detectChanges()

    await openPanelAndRender()

    const labels = removeButtons().map((b) => b.getAttribute('aria-label'))
    expect(labels).toEqual(['Remove filter: Status: Status active', 'Remove filter: Status: Status inactive'])
    expect(new Set(labels).size).toBe(labels.length)
  })

  it('should give IS_NOT_EMPTY filters a yes/no remove button name', async () => {
    fixture.componentRef.setInput('columns', [
      makeColumn({
        id: 'active',
        nameKey: 'Active',
        columnType: ColumnType.STRING,
        filterType: FilterType.IS_NOT_EMPTY,
      }),
    ])
    stateService.filters.set([
      { columnId: 'active', filterType: FilterType.IS_NOT_EMPTY, value: true } as Filter,
      { columnId: 'active', filterType: FilterType.IS_NOT_EMPTY, value: false } as Filter,
    ])
    fixture.detectChanges()

    await openPanelAndRender()

    const labels = removeButtons().map((b) => b.getAttribute('aria-label'))
    expect(labels).toEqual(['Remove filter: Active: Yes', 'Remove filter: Active: No'])
    expect(new Set(labels).size).toBe(labels.length)
  })

  it('should fall back to the column name for a relative date column without a plain-text value', async () => {
    fixture.componentRef.setInput('columns', [
      makeColumn({ id: 'created', nameKey: 'Created', columnType: ColumnType.RELATIVE_DATE }),
    ])
    stateService.filters.set([{ columnId: 'created', value: 7 } as Filter])
    fixture.detectChanges()

    await openPanelAndRender()

    const labels = removeButtons().map((b) => b.getAttribute('aria-label'))
    expect(labels).toEqual(['Remove filter: Created'])
  })

  it('should keep naming a plain string filter value after the column', async () => {
    fixture.componentRef.setInput('columns', [
      makeColumn({ id: 'name', nameKey: 'Name', columnType: ColumnType.STRING }),
    ])
    stateService.filters.set([{ columnId: 'name', value: 'Jane' } as Filter])
    fixture.detectChanges()

    await openPanelAndRender()

    expect(removeButtons().map((b) => b.getAttribute('aria-label'))).toEqual(['Remove filter: Name: Jane'])
  })
})
