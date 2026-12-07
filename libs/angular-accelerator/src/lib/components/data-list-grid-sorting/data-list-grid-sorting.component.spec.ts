import { ComponentFixture, TestBed } from '@angular/core/testing'
import userEvent from '@testing-library/user-event'
import { FormsModule } from '@angular/forms'
import { By } from '@angular/platform-browser'
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed'
import { Select } from '@openng/optimus-ui/select'
import { TranslateModule, TranslateService } from '@ngx-translate/core'
import { firstValueFrom } from 'rxjs'
import { expectNoAxeViolations, PSelectHarness, provideTranslateTestingService } from '@onecx/angular-testing'
import { AngularAcceleratorOptimusModule } from '../../angular-accelerator-optimus.module'
import { DataSortDirection } from '../../model/data-sort-direction'
import { DataTableColumn } from '../../model/data-table-column.model'
import { DataListGridSortingComponent } from './data-list-grid-sorting.component'
import { OcxTooltipDirective } from '../../directives/tooltip.directive'
import { DataViewStateService } from '../../services/data-view-state.service'

describe('DataListGridSortingComponent', () => {
  let component: DataListGridSortingComponent
  let fixture: ComponentFixture<DataListGridSortingComponent>
  let stateService: DataViewStateService

  const makeColumn = (overrides: Partial<DataTableColumn> = {}): DataTableColumn =>
    ({
      id: overrides.id ?? 'id',
      nameKey: overrides.nameKey ?? 'nameKey',
      sortable: overrides.sortable ?? false,
    }) as DataTableColumn

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [DataListGridSortingComponent],
      imports: [AngularAcceleratorOptimusModule, FormsModule, TranslateModule.forRoot(), OcxTooltipDirective],
      providers: [
        provideTranslateTestingService({
          en: require('../../../../assets/i18n/en.json'),
          de: require('../../../../assets/i18n/de.json'),
        }),
        DataViewStateService,
      ],
    }).compileComponents()

    fixture = TestBed.createComponent(DataListGridSortingComponent)
    component = fixture.componentInstance
    stateService = TestBed.inject(DataViewStateService)
  })

  it('should create', () => {
    fixture.detectChanges()
    expect(component).toBeTruthy()
  })

  describe('accessibility', () => {
    beforeEach(async () => {
      fixture.componentRef.setInput('columns', [makeColumn({ id: 'a', nameKey: 'Column A', sortable: true })])
      stateService.sortColumn.set('a')
      fixture.detectChanges()
      await fixture.whenStable()
      fixture.detectChanges()
    })

    it('should have no axe violations', async () => {
      await expectNoAxeViolations(fixture.nativeElement)
    })

    it('should render the selected sorting option as text without aria-label on the role-less span', () => {
      const combobox: HTMLElement = fixture.nativeElement.querySelector(
        '#dataListGridSortingDropdown span[role="combobox"]'
      )

      expect(combobox.textContent).toContain('Column A')
      expect(fixture.nativeElement.querySelectorAll('span[aria-label]:not([role])').length).toBe(0)
    })

    it('should render the opened dropdown options as text without aria-label on the role-less span', async () => {
      const select = await TestbedHarnessEnvironment.documentRootLoader(fixture).getHarness(PSelectHarness)
      await select.open()
      await fixture.whenStable()
      fixture.detectChanges()

      const optionSpans: NodeListOf<HTMLElement> = fixture.nativeElement.querySelectorAll(
        '.p-select-list span:not([role])'
      )
      expect(optionSpans.length).toBeGreaterThan(0)
      optionSpans.forEach((span) => {
        expect(span.hasAttribute('aria-label')).toBe(false)
      })
      expect(optionSpans[0].textContent).toContain('Column A')
    })
  })

  it('should not autofocus the sorting select', () => {
    fixture.detectChanges()

    const select = fixture.debugElement.query(By.directive(Select))
    const focusInput = select.nativeElement.querySelector('#dataListGridSortingDropdownInput')

    expect(select.componentInstance.autofocus).toBe(false)
    expect(focusInput.hasAttribute('autofocus')).toBe(false)
    expect(document.activeElement).not.toBe(focusInput)
  })

  describe('dropdownOptions + selectedSortingOption', () => {
    it('should derive dropdownOptions from sortable columns only and derive selectedSortingOption from sortField', () => {
      fixture.componentRef.setInput('columns', [
        makeColumn({ id: 'a', nameKey: 'A', sortable: true }),
        makeColumn({ id: 'b', nameKey: 'B', sortable: false }),
      ])
      fixture.detectChanges()

      expect(component.dropdownOptions()).toEqual([{ columnId: 'a', columnName: 'A' }])
    })
  })

  describe('selectSorting', () => {
    it('should call stateService.setSortColumn with selected column id', () => {
      fixture.detectChanges()
      const setSortColumnSpy = jest.spyOn(stateService.sortColumn, 'set')

      component.selectSorting({ value: { columnId: 'c', columnName: 'C' } } as any)
      TestBed.tick()

      expect(setSortColumnSpy).toHaveBeenCalledWith('c')
      expect(component.stateService.sortColumn()).toBe('c')
    })
  })

  describe('sortDirectionChanged / nextSortDirection', () => {
    it('should cycle sort direction based on sortStates and call stateService.setSortDirection', () => {
      component.sortDirection = DataSortDirection.ASCENDING
      fixture.detectChanges()

      component.sortDirectionChanged()
      TestBed.tick()

      expect(component.stateService.sortDirection()).toBe(DataSortDirection.DESCENDING)
    })

    it('should cycle through all available sortStates', () => {
      fixture.componentRef.setInput('sortStates', [
        DataSortDirection.ASCENDING,
        DataSortDirection.DESCENDING,
        DataSortDirection.NONE,
      ])
      stateService.sortDirection.set(DataSortDirection.NONE)
      fixture.detectChanges()

      const nextDirection = component.nextSortDirection()
      expect(nextDirection).toBe(DataSortDirection.ASCENDING)
    })
  })

  describe('sort direction button keyboard activation', () => {
    it.each([
      ['Enter', '{Enter}'],
      ['Space', ' '],
    ])('should advance exactly one state on %s', async (_name, keys) => {
      fixture.componentRef.setInput('sortStates', [
        DataSortDirection.ASCENDING,
        DataSortDirection.DESCENDING,
        DataSortDirection.NONE,
      ])
      component.sortDirection = DataSortDirection.ASCENDING
      fixture.detectChanges()
      const changeSpy = jest.spyOn(component.sortDirectionChange, 'emit')
      const button = fixture.nativeElement.querySelector('#dataListGridSortingButton button') as HTMLElement

      button.focus()
      await userEvent.setup().keyboard(keys)

      expect(changeSpy).toHaveBeenCalledTimes(1)
      expect(changeSpy).toHaveBeenCalledWith(DataSortDirection.DESCENDING)
      expect(component.stateService.sortDirection()).toBe(DataSortDirection.DESCENDING)
    })
  })

  describe('icon + title mapping', () => {
    it('should return correct icon and title keys for all direction cases', () => {
      component.sortDirection = DataSortDirection.NONE
      fixture.detectChanges()
      expect(component.sortIcon()).toBe('pi-sort-alt')
      expect(component.sortDirectionToTitle(DataSortDirection.NONE)).toBe(
        'OCX_LIST_GRID_SORT.TOGGLE_BUTTON.DEFAULT_TOOLTIP'
      )

      component.sortDirection = DataSortDirection.ASCENDING
      fixture.detectChanges()
      expect(component.sortIcon()).toBe('pi-sort-amount-up')
      expect(component.sortDirectionToTitle(DataSortDirection.ASCENDING)).toBe(
        'OCX_LIST_GRID_SORT.TOGGLE_BUTTON.ASCENDING_TOOLTIP'
      )

      component.sortDirection = DataSortDirection.DESCENDING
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
      component.sortDirection = direction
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

  describe('sortField input setter', () => {
    it('should delegate sortField input setter to stateService.sortColumn', () => {
      const setSortColumnSpy = jest.spyOn(stateService.sortColumn, 'set')

      fixture.componentRef.setInput('sortField', 'name')
      fixture.detectChanges()

      expect(setSortColumnSpy).toHaveBeenCalledWith('name')
    })
  })
})
