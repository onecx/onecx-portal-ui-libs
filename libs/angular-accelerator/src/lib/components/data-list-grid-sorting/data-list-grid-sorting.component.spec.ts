import { ComponentFixture, TestBed } from '@angular/core/testing'

import { FormsModule } from '@angular/forms'
import { TranslateModule, TranslateService } from '@ngx-translate/core'
import { firstValueFrom } from 'rxjs'
import { provideTranslateTestingService } from '@onecx/angular-testing'
import { AngularAcceleratorPrimeNgModule } from '../../angular-accelerator-primeng.module'
import { DataSortDirection } from '../../model/data-sort-direction'
import { DataTableColumn } from '../../model/data-table-column.model'
import { DataListGridSortingComponent } from './data-list-grid-sorting.component'
import { OcxTooltipDirective } from '../../directives/tooltip.directive'

describe('DataListGridSortingComponent', () => {
  let component: DataListGridSortingComponent
  let fixture: ComponentFixture<DataListGridSortingComponent>

  const makeColumn = (overrides: Partial<DataTableColumn> = {}): DataTableColumn =>
    ({
      id: overrides.id ?? 'id',
      nameKey: overrides.nameKey ?? 'nameKey',
      sortable: overrides.sortable ?? false,
    }) as DataTableColumn

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [DataListGridSortingComponent],
      imports: [AngularAcceleratorPrimeNgModule, FormsModule, TranslateModule.forRoot(), OcxTooltipDirective],
      providers: [
        provideTranslateTestingService({
          en: require('../../../../assets/i18n/en.json'),
          de: require('../../../../assets/i18n/de.json'),
        }),
      ],
    }).compileComponents()

    fixture = TestBed.createComponent(DataListGridSortingComponent)
    component = fixture.componentInstance
  })

  it('should create', () => {
    fixture.detectChanges()
    expect(component).toBeTruthy()
  })

  describe('dropdownOptions + selectedSortingOption', () => {
    it('should derive dropdownOptions from sortable columns only and derive selectedSortingOption from sortField', () => {
      fixture.componentRef.setInput('columns', [
        makeColumn({ id: 'a', nameKey: 'A', sortable: true }),
        makeColumn({ id: 'b', nameKey: 'B', sortable: false }),
      ])
      fixture.componentRef.setInput('sortField', 'a')
      fixture.detectChanges()

      expect(component.dropdownOptions()).toEqual([{ columnId: 'a', columnName: 'A' }])
      expect(component.selectedSortingOption()).toEqual({ columnId: 'a', columnName: 'A' })
    })
  })

  describe('constructor effect (componentStateChanged)', () => {
    it('should emit componentStateChanged whenever sortField/sortDirection changes', () => {
      const emitSpy = jest.spyOn(component.componentStateChanged, 'emit')

      fixture.componentRef.setInput('sortField', 'x')
      fixture.componentRef.setInput('sortDirection', DataSortDirection.NONE)
      fixture.detectChanges()

      expect(emitSpy).toHaveBeenCalledWith({
        sorting: { sortColumn: 'x', sortDirection: DataSortDirection.NONE },
      })

      emitSpy.mockClear()

      component.sortDirection.set(DataSortDirection.ASCENDING)
      fixture.detectChanges()

      expect(emitSpy).toHaveBeenCalledWith({
        sorting: { sortColumn: 'x', sortDirection: DataSortDirection.ASCENDING },
      })
    })
  })

  describe('selectSorting', () => {
    it('should set sortField and emit sortChange', () => {
      const sortChangeSpy = jest.spyOn(component.sortChange, 'emit')

      fixture.detectChanges()

      component.selectSorting({ value: { columnId: 'c', columnName: 'C' } } as any)

      expect(component.sortField()).toBe('c')
      expect(sortChangeSpy).toHaveBeenCalledWith('c')
    })
  })

  describe('sortDirectionChanged / nextSortDirection', () => {
    it('should cycle sort direction based on sortStates and emit sortDirectionChange', () => {
      const sortDirectionChangeSpy = jest.spyOn(component.sortDirectionChange, 'emit')

      fixture.componentRef.setInput('sortStates', [DataSortDirection.ASCENDING, DataSortDirection.DESCENDING])
      fixture.componentRef.setInput('sortDirection', DataSortDirection.ASCENDING)
      fixture.detectChanges()

      component.sortDirectionChanged()

      expect(component.sortDirection()).toBe(DataSortDirection.DESCENDING)
      expect(sortDirectionChangeSpy).toHaveBeenCalledWith(DataSortDirection.DESCENDING)
    })
  })

  describe('icon + title mapping', () => {
    it('should return correct icon and title keys for all direction cases', () => {
      fixture.componentRef.setInput('sortDirection', DataSortDirection.NONE)
      fixture.detectChanges()
      expect(component.sortIcon()).toBe('pi-sort-alt')
      expect(component.sortDirectionToTitle(DataSortDirection.NONE)).toBe(
        'OCX_LIST_GRID_SORT.TOGGLE_BUTTON.DEFAULT_TOOLTIP'
      )

      fixture.componentRef.setInput('sortDirection', DataSortDirection.ASCENDING)
      fixture.detectChanges()
      expect(component.sortIcon()).toBe('pi-sort-amount-up')
      expect(component.sortDirectionToTitle(DataSortDirection.ASCENDING)).toBe(
        'OCX_LIST_GRID_SORT.TOGGLE_BUTTON.ASCENDING_TOOLTIP'
      )

      fixture.componentRef.setInput('sortDirection', DataSortDirection.DESCENDING)
      fixture.detectChanges()
      expect(component.sortIcon()).toBe('pi-sort-amount-down')
      expect(component.sortDirectionToTitle(DataSortDirection.DESCENDING)).toBe(
        'OCX_LIST_GRID_SORT.TOGGLE_BUTTON.DESCENDING_TOOLTIP'
      )
    })
  })

  describe('sortDirectionToLabel', () => {
    it.each([
      [DataSortDirection.ASCENDING, 'OCX_LIST_GRID_SORT.DIRECTION.ASCENDING'],
      [DataSortDirection.DESCENDING, 'OCX_LIST_GRID_SORT.DIRECTION.DESCENDING'],
      [DataSortDirection.NONE, 'OCX_LIST_GRID_SORT.DIRECTION.NONE'],
    ])('should map %s to %s', (direction, key) => {
      expect(component.sortDirectionToLabel(direction)).toBe(key)
    })
  })

  describe('sorting button accessible name', () => {
    const renderIn = async (lang: string, direction: DataSortDirection) => {
      await firstValueFrom(TestBed.inject(TranslateService).use(lang))
      component.sortDirection.set(direction)
      fixture.detectChanges()
      await fixture.whenStable()
      fixture.detectChanges()
      return (
        fixture.nativeElement.querySelector('#dataListGridSortingButton button') as HTMLButtonElement
      ).getAttribute('aria-label')
    }

    it.each([
      [
        'en',
        DataSortDirection.ASCENDING,
        'Current sorting direction: Ascending. Toggle sorting direction to Descending',
      ],
      [
        'en',
        DataSortDirection.DESCENDING,
        'Current sorting direction: Descending. Toggle sorting direction to Ascending',
      ],
      [
        'de',
        DataSortDirection.ASCENDING,
        'Aktuelle Sortierrichtung: Aufsteigend. Sortierrichtung auf Absteigend ändern',
      ],
      [
        'de',
        DataSortDirection.DESCENDING,
        'Aktuelle Sortierrichtung: Absteigend. Sortierrichtung auf Aufsteigend ändern',
      ],
    ])('should translate the sort direction sentence (%s, %s)', async (lang, direction, expected) => {
      expect(await renderIn(lang, direction)).toBe(expected)
    })

    it.each(['en', 'de'])('should not expose raw enum values or translation keys in aria-labels (%s)', async (lang) => {
      await renderIn(lang, DataSortDirection.ASCENDING)

      const labels = Array.from(fixture.nativeElement.querySelectorAll('[aria-label]')).map((el) =>
        (el as HTMLElement).getAttribute('aria-label')
      )

      expect(labels.length).toBeGreaterThan(0)
      labels.forEach((label) => {
        expect(label).not.toMatch(/\b(ASCENDING|DESCENDING|NONE)\b/)
        expect(label).not.toMatch(/[A-Z_]+\.[A-Z_.]+/)
      })
    })
  })
})
