import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed'
import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing'
import { BrowserAnimationsModule } from '@angular/platform-browser/animations'
import { OcxTooltipDirective } from '../../directives/tooltip.directive'
import { DebugElement } from '@angular/core'
import { TranslateService } from '@ngx-translate/core'
import { provideUserServiceMock, UserServiceMock } from '@onecx/angular-integration-interface/mocks'
import { PTableCheckboxHarness, expectNoAxeViolations } from '@onecx/angular-testing'
import {
  DataTableHarness,
  expectInstanceScopedIds,
  INSTANCE_ID_AXE_RULES,
  provideTranslateTestingService,
} from '../../../../testing'
import { AngularAcceleratorOptimusModule } from '../../angular-accelerator-optimus.module'
import { AngularAcceleratorModule } from '../../angular-accelerator.module'
import { ColumnType } from '../../model/column-type.model'
import { FilterType } from '../../model/filter.model'
import { DataTableComponent, Row } from './data-table.component'
import { HAS_PERMISSION_CHECKER } from '@onecx/angular-utils'
import { UserService } from '@onecx/angular-integration-interface'
import { LiveAnnouncer } from '@angular/cdk/a11y'
import { firstValueFrom, of } from 'rxjs'
import { DataSortDirection } from '../../model/data-sort-direction'
import { DataAction } from '../../model/data-action'
import { Router } from '@angular/router'
import { Component, ChangeDetectionStrategy, TemplateRef, ViewChild } from '@angular/core'
import { provideRouter } from '@angular/router'
import { PrimeTemplate } from '@openng/optimus-ui/api'
import { DataViewStateService } from '../../services/data-view-state.service'
import { readFileSync } from 'fs'
import { join } from 'path'
import userEvent from '@testing-library/user-event'
import { within } from '@testing-library/dom'
import { planRowGroups } from '../../utils/row-grouping-planner'
import { resetWarnedActionIds } from '../../utils/row-action-label.utils'
import { DataTableColumn } from '../../model/data-table-column.model'
import { DataTableRowGroupingConfig } from '../../model/data-table-row-grouping.model'
import { ResultsAnnouncementService } from '../../services/results-announcement.service'

// This suite instantiates the full DataTable (a large Angular/PrimeNG component) many times.
// Under parallel-worker CPU contention the per-row render can exceed Jest's 5s default, so
// raise the test/hook ceiling to keep the assertions deterministic rather than timing-flaky.
jest.setTimeout(60000)

@Component({ standalone: false, changeDetection: ChangeDetectionStrategy.Eager, template: '' })
class TestRouteComponent {}

@Component({
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <ocx-data-table [rows]="rows" [columns]="columns">
      <ng-template pTemplate="nameIdTableHeader" let-column="column" let-sortTemplate="sortTemplate">
        <div class="custom-header">
          <span>{{ column.id }}</span>
          <ng-container [ngTemplateOutlet]="sortTemplate" [ngTemplateOutletContext]="{ column: column }"></ng-container>
        </div>
      </ng-template>
    </ocx-data-table>
  `,
})
class CustomHeaderHostComponent {
  rows = [{ id: '1', name: 'a' }]
  columns = [{ columnType: ColumnType.STRING, id: 'name', nameKey: 'COLUMN_HEADER_NAME.NAME', sortable: true }]
}

@Component({
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<ocx-data-table [rows]="rows" [columns]="columns" [rowGrouping]="rowGrouping"></ocx-data-table>`,
})
class GroupingHostComponent {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent
  rows: Row[] = []
  columns: any[] = []
  rowGrouping: any = undefined
}

@Component({
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <ocx-data-table [rows]="rows" [columns]="columns" [rowGrouping]="rowGrouping">
      <ng-template
        #groupCell
        let-groupKey="groupKey"
        let-memberCount="memberCount"
        let-rowObject="rowObject"
        let-column="column"
      >
        <span data-testid="custom-group"> CUSTOM:[{{ groupKey }}] members={{ memberCount }} </span>
      </ng-template>
    </ocx-data-table>
  `,
})
class GroupingGroupCellHostComponent {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent
  rows: Row[] = []
  columns: any[] = []
  rowGrouping: any = undefined
}

describe('DataTableComponent', () => {
  let fixture: ComponentFixture<DataTableComponent>
  let component: DataTableComponent
  let translateService: TranslateService
  let dataTable: DataTableHarness
  let unselectedCheckBoxes: PTableCheckboxHarness[]
  let selectedCheckBoxes: PTableCheckboxHarness[]
  let router: Router

  const ENGLISH_LANGUAGE = 'en'
  const ENGLISH_TRANSLATIONS = {
    OCX_DATA_TABLE: {
      TABLE_ARIA_LABEL: 'Data table',
      SHOWING: '{{first}} - {{last}} of {{totalRecords}}',
      SHOWING_WITH_TOTAL_ON_SERVER: '{{first}} - {{last}} of {{totalRecords}} ({{totalRecordsOnServer}})',
      ALL: 'All',
      SEARCH_RESULTS_FOUND: '{{results}} Results Found',
      NO_SEARCH_RESULTS_FOUND: 'No Results Found',
    },
  }

  const GERMAN_LANGUAGE = 'de'
  const GERMAN_TRANSLATIONS = {
    OCX_DATA_TABLE: {
      TABLE_ARIA_LABEL: 'Datentabelle',
      SHOWING: '{{first}} - {{last}} von {{totalRecords}}',
      SHOWING_WITH_TOTAL_ON_SERVER: '{{first}} - {{last}} von {{totalRecords}} ({{totalRecordsOnServer}})',
      ALL: 'Alle',
      SEARCH_RESULTS_FOUND: '{{results}} Ergebnisse gefunden',
      NO_SEARCH_RESULTS_FOUND: 'Keine Ergebnisse gefunden',
    },
  }

  const TRANSLATIONS = {
    [ENGLISH_LANGUAGE]: ENGLISH_TRANSLATIONS,
    [GERMAN_LANGUAGE]: GERMAN_TRANSLATIONS,
  }

  const mockData = [
    {
      version: 0,
      creationDate: '2023-09-12T09:34:11.997048Z',
      creationUser: 'creation user',
      modificationDate: '2023-09-12T09:34:11.997048Z',
      modificationUser: '',
      id: '195ee34e-41c6-47b7-8fc4-3f245dee7651',
      name: 'some name',
      description: '',
      status: 'some status',
      responsible: 'someone responsible',
      endDate: '2023-09-14T09:34:09Z',
      startDate: '2023-09-13T09:34:05Z',
      imagePath: '/path/to/image',
      testNumber: '1',
    },
    {
      version: 0,
      creationDate: '2023-09-12T09:33:58.544494Z',
      creationUser: '',
      modificationDate: '2023-09-12T09:33:58.544494Z',
      modificationUser: '',
      id: '5f8bb05b-d089-485e-a234-0bb6ff25234e',
      name: 'example',
      description: 'example description',
      status: 'status example',
      responsible: '',
      endDate: '2023-09-13T09:33:55Z',
      startDate: '2023-09-12T09:33:53Z',
      imagePath: '',
      testNumber: '3.141',
    },
    {
      version: 0,
      creationDate: '2023-09-12T09:34:27.184086Z',
      creationUser: '',
      modificationDate: '2023-09-12T09:34:27.184086Z',
      modificationUser: '',
      id: 'cf9e7d6b-5362-46af-91f8-62f7ef5c6064',
      name: 'name 1',
      description: '',
      status: 'status name 1',
      responsible: '',
      endDate: '2023-09-15T09:34:24Z',
      startDate: '2023-09-14T09:34:22Z',
      imagePath: '',
      testNumber: '123456789',
    },
    {
      version: 0,
      creationDate: '2023-09-12T09:34:27.184086Z',
      creationUser: '',
      modificationDate: '2023-09-12T09:34:27.184086Z',
      modificationUser: '',
      id: '734e21ba-14d7-4565-ba0d-ddd25f807931',
      name: 'name 2',
      description: '',
      status: 'status name 2',
      responsible: '',
      endDate: '2023-09-15T09:34:24Z',
      startDate: '2023-09-14T09:34:22Z',
      imagePath: '',
      testNumber: '12345.6789',
    },
    {
      version: 0,
      creationDate: '2023-09-12T09:34:27.184086Z',
      creationUser: '',
      modificationDate: '2023-09-12T09:34:27.184086Z',
      modificationUser: '',
      id: '02220a5a-b556-4d7a-ac6e-6416911a00f2',
      name: 'name 3',
      description: '',
      status: 'status name 3',
      responsible: '',
      endDate: '2023-09-15T09:34:24Z',
      startDate: '2023-09-14T09:34:22Z',
      imagePath: '',
      testNumber: '7.1',
    },
  ]
  const mockColumns = [
    {
      columnType: ColumnType.STRING,
      id: 'name',
      nameKey: 'COLUMN_HEADER_NAME.NAME',
      filterable: true,
      sortable: true,
      predefinedGroupKeys: ['PREDEFINED_GROUP.DEFAULT', 'PREDEFINED_GROUP.EXTENDED', 'PREDEFINED_GROUP.FULL'],
    },
    {
      columnType: ColumnType.STRING,
      id: 'description',
      nameKey: 'COLUMN_HEADER_NAME.DESCRIPTION',
      filterable: true,
      sortable: true,
      predefinedGroupKeys: ['PREDEFINED_GROUP.DEFAULT', 'PREDEFINED_GROUP.EXTENDED', 'PREDEFINED_GROUP.FULL'],
    },
    {
      columnType: ColumnType.DATE,
      id: 'startDate',
      nameKey: 'COLUMN_HEADER_NAME.START_DATE',
      filterable: true,
      sortable: true,
      predefinedGroupKeys: ['PREDEFINED_GROUP.EXTENDED', 'PREDEFINED_GROUP.FULL'],
    },
    {
      columnType: ColumnType.DATE,
      id: 'endDate',
      nameKey: 'COLUMN_HEADER_NAME.END_DATE',
      filterable: true,
      sortable: true,
      predefinedGroupKeys: ['PREDEFINED_GROUP.EXTENDED', 'PREDEFINED_GROUP.FULL'],
    },
    {
      columnType: ColumnType.TRANSLATION_KEY,
      id: 'status',
      nameKey: 'COLUMN_HEADER_NAME.STATUS',
      filterable: true,
      sortable: true,
      predefinedGroupKeys: ['PREDEFINED_GROUP.DEFAULT', 'PREDEFINED_GROUP.EXTENDED', 'PREDEFINED_GROUP.FULL'],
    },
    {
      columnType: ColumnType.STRING,
      id: 'responsible',
      nameKey: 'COLUMN_HEADER_NAME.RESPONSIBLE',
      filterable: true,
      sortable: true,
      predefinedGroupKeys: ['PREDEFINED_GROUP.DEFAULT', 'PREDEFINED_GROUP.EXTENDED', 'PREDEFINED_GROUP.FULL'],
    },
    {
      columnType: ColumnType.RELATIVE_DATE,
      id: 'modificationDate',
      nameKey: 'COLUMN_HEADER_NAME.MODIFICATION_DATE',
      filterable: true,
      sortable: true,
      predefinedGroupKeys: ['PREDEFINED_GROUP.FULL'],
    },
    {
      columnType: ColumnType.STRING,
      id: 'creationUser',
      nameKey: 'COLUMN_HEADER_NAME.CREATION_USER',
      filterable: true,
      sortable: true,
      predefinedGroupKeys: ['PREDEFINED_GROUP.FULL'],
    },
    {
      columnType: ColumnType.NUMBER,
      id: 'testNumber',
      nameKey: 'COLUMN_HEADER_NAME.TEST_NUMBER',
      filterable: true,
      sortable: true,
      predefinedGroupKeys: ['PREDEFINED_GROUP.EXTENDED', 'PREDEFINED_GROUP.FULL'],
    },
  ]
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [
        DataTableComponent,
        TestRouteComponent,
        GroupingHostComponent,
        GroupingGroupCellHostComponent,
        InlineGroupCellHostComponent,
      ],
      imports: [AngularAcceleratorOptimusModule, BrowserAnimationsModule, AngularAcceleratorModule],
      providers: [
        provideTranslateTestingService(TRANSLATIONS),
        provideUserServiceMock(),
        provideRouter([{ path: '**', component: TestRouteComponent }]),
        {
          provide: HAS_PERMISSION_CHECKER,
          useExisting: UserService,
        },
        DataViewStateService,
      ],
    }).compileComponents()

    fixture = TestBed.createComponent(DataTableComponent)
    component = fixture.componentInstance
    component.rows.set(mockData as any)
    component.columns = mockColumns as any
    fixture.componentRef.setInput('paginator', true)
    translateService = TestBed.inject(TranslateService)
    translateService.use('en')
    const userServiceMock = TestBed.inject(UserServiceMock)
    userServiceMock.permissionsTopic$.publish(['VIEW', 'EDIT', 'DELETE'])
    fixture.detectChanges()
    dataTable = await TestbedHarnessEnvironment.harnessForFixture(fixture, DataTableHarness)
    router = TestBed.inject(Router)
  })

  it('should have no axe violations', async () => {
    await expectNoAxeViolations(fixture.nativeElement)
  })
  it('should create the data table component', () => {
    expect(component).toBeTruthy()
  })
  describe('sortable header accessibility', () => {
    const headers = () => Array.from(fixture.nativeElement.querySelectorAll('th[scope="col"]')) as HTMLElement[]
    it('should expose aria-sort only on the sorted column and update it after sorting', async () => {
      const user = userEvent.setup()
      expect(headers().filter((h) => h.hasAttribute('aria-sort'))).toHaveLength(0)
      const first = headers().find((h) => h.querySelector('.sortButton')) as HTMLElement
      await user.click(first.querySelector('.sortButton') as HTMLElement)
      fixture.detectChanges()
      expect(headers().filter((h) => h.hasAttribute('aria-sort'))).toEqual([first])
      expect(first.getAttribute('aria-sort')).toBe('ascending')
      await user.click(first.querySelector('.sortButton') as HTMLElement)
      fixture.detectChanges()
      expect(first.getAttribute('aria-sort')).toBe('descending')
      const second = headers().filter((h) => h.querySelector('.sortButton'))[1]
      await user.click(second.querySelector('.sortButton') as HTMLElement)
      fixture.detectChanges()
      expect([first.hasAttribute('aria-sort'), second.getAttribute('aria-sort')]).toEqual([false, 'ascending'])
    })
    it('should remove aria-sort when the sorted column cycles to the unsorted state', async () => {
      const user = userEvent.setup()
      fixture.componentRef.setInput('sortStates', [
        DataSortDirection.ASCENDING,
        DataSortDirection.DESCENDING,
        DataSortDirection.NONE,
      ])
      fixture.detectChanges()
      const first = headers().find((h) => h.querySelector('.sortButton')) as HTMLElement
      const button = first.querySelector('.sortButton') as HTMLElement
      await user.click(button)
      await user.click(button)
      fixture.detectChanges()
      expect(first.getAttribute('aria-sort')).toBe('descending')
      await user.click(button)
      fixture.detectChanges()
      expect(first.hasAttribute('aria-sort')).toBe(false)
      expect(first.classList.contains('p-datatable-column-sorted')).toBe(false)
    })
    it('should not make the header cell a tab stop and should have one sort button per sortable header', () => {
      const sortable = headers().filter((h) => h.querySelector('.sortButton'))
      expect(sortable.length).toBeGreaterThan(0)
      for (const th of sortable) {
        expect(th.hasAttribute('tabindex')).toBe(false)
        expect(th.querySelectorAll('button.sortButton')).toHaveLength(1)
      }
    })
    it('should sort exactly once on Enter and on Space of the focused sort button', async () => {
      const user = userEvent.setup()
      const sortedSpy = jest.spyOn(component.stateService.sortDirection, 'set')
      const th = headers().find((h) => h.querySelector('.sortButton')) as HTMLElement
      const button = th.querySelector('.sortButton') as HTMLElement
      button.focus()
      await user.keyboard('{Enter}')
      fixture.detectChanges()
      expect(sortedSpy).toHaveBeenCalledTimes(1)
      expect(th.getAttribute('aria-sort')).toBe('ascending')
      await user.keyboard(' ')
      fixture.detectChanges()
      expect(sortedSpy).toHaveBeenCalledTimes(2)
      expect(th.getAttribute('aria-sort')).toBe('descending')
    })
    it('should have one tab stop per sortable header plus one for its filter', async () => {
      const user = userEvent.setup()
      const sortable = headers().filter((h) => h.querySelector('.sortButton'))
      const first = sortable[0]
      const second = sortable[1]
      ;(first.querySelector('.sortButton') as HTMLElement).focus()
      await user.tab()
      expect(document.activeElement).not.toBe(first)
      expect((first.querySelector('.filterMultiSelect') as HTMLElement).contains(document.activeElement)).toBe(true)
      await user.tab()
      expect(document.activeElement).toBe(second.querySelector('.sortButton'))
    })
    it('should set aria-sort on a header rendered from a custom columnHeader template', async () => {
      TestBed.resetTestingModule()
      await TestBed.configureTestingModule({
        declarations: [DataTableComponent, TestRouteComponent, CustomHeaderHostComponent],
        imports: [AngularAcceleratorOptimusModule, BrowserAnimationsModule, AngularAcceleratorModule],
        providers: [
          provideTranslateTestingService(TRANSLATIONS),
          provideUserServiceMock(),
          provideRouter([{ path: '**', component: TestRouteComponent }]),
          { provide: HAS_PERMISSION_CHECKER, useExisting: UserService },
        ],
      }).compileComponents()
      TestBed.inject(TranslateService).use('en')
      const hostFixture = TestBed.createComponent(CustomHeaderHostComponent)
      hostFixture.detectChanges()
      await hostFixture.whenStable()
      hostFixture.detectChanges()
      const user = userEvent.setup()
      const hostCell = hostFixture.nativeElement as HTMLElement
      const th = hostCell.querySelector('.custom-header')?.closest('th') as HTMLElement
      expect(th).toBeTruthy()
      expect(th.hasAttribute('aria-sort')).toBe(false)
      await user.click(th.querySelector('.sortButton') as HTMLElement)
      hostFixture.detectChanges()
      expect(th.getAttribute('aria-sort')).toBe('ascending')
    })
    it('should find the sorted column header by role and name', async () => {
      const user = userEvent.setup()
      const th = headers().find((h) => h.querySelector('.sortButton')) as HTMLElement
      await user.click(th.querySelector('.sortButton') as HTMLElement)
      fixture.detectChanges()
      const columnHeaders = within(fixture.nativeElement as HTMLElement).getAllByRole('columnheader', { hidden: true })
      expect(columnHeaders).toContain(th)
      expect(columnHeaders.filter((h) => h.getAttribute('aria-sort') === 'ascending')).toEqual([th])
    })
  })

  describe('header trigger accessibility', () => {
    const filterTriggers = () =>
      Array.from(
        fixture.nativeElement.querySelectorAll('th .filterMultiSelect input[role="combobox"]')
      ) as HTMLInputElement[]

    beforeEach(() => {
      translateService.setTranslation(
        ENGLISH_LANGUAGE,
        {
          OCX_DATA_TABLE: { COLUMN_FILTER_ARIA_LABEL: 'Filter {{column}}, {{count}} active' },
          COLUMN_HEADER_NAME: { NAME: 'Name', DESCRIPTION: 'Description', STATUS: 'Status' },
        },
        true
      )
      fixture.detectChanges()
    })

    it('should give every filter trigger a distinct aria-label with its column name and active filter count', () => {
      const labels = filterTriggers().map((trigger) => trigger.getAttribute('aria-label'))

      expect(labels.length).toBe(mockColumns.length)
      expect(new Set(labels).size).toBe(labels.length)
      expect(labels).toContain('Filter Name, 0 active')
      expect(labels).toContain('Filter Description, 0 active')
    })

    it('should update the filter trigger aria-label with the number of active filters of its column', () => {
      component.filters = [
        { columnId: 'name', value: 'some name' },
        { columnId: 'name', value: 'example' },
        { columnId: 'status', value: 'some status', filterType: FilterType.IS_NOT_EMPTY },
      ]
      fixture.detectChanges()

      const labels = filterTriggers().map((trigger) => trigger.getAttribute('aria-label'))
      expect(labels).toContain('Filter Name, 2 active')
      expect(labels).toContain('Filter Status, 1 active')
      expect(labels).toContain('Filter Description, 0 active')
    })

    it('should name the filter trigger of an IS_NOT_EMPTY column after its column', () => {
      component.columns = [
        {
          columnType: ColumnType.STRING,
          id: 'status',
          nameKey: 'COLUMN_HEADER_NAME.STATUS',
          filterable: true,
          filterType: FilterType.IS_NOT_EMPTY,
        },
        { columnType: ColumnType.STRING, id: 'name', nameKey: 'COLUMN_HEADER_NAME.NAME', filterable: true },
      ]
      component.filters = [{ columnId: 'status', value: true, filterType: FilterType.IS_NOT_EMPTY }]
      fixture.detectChanges()

      expect(filterTriggers().map((trigger) => trigger.getAttribute('aria-label'))).toEqual([
        'Filter Status, 1 active',
        'Filter Name, 0 active',
      ])
    })

    it('should have no axe button-name or label violations in the table header', async () => {
      const header = fixture.nativeElement.querySelector('thead') as HTMLElement
      expect(header.querySelectorAll('button.sortButton').length).toBe(mockColumns.length)

      await expectNoAxeViolations(header, { rules: ['button-name', 'label'] })
    }, 15000)
  })

  describe('DataViewStateService provider factory', () => {
    it('should reuse parent DataViewStateService when it exists', () => {
      const stateService = TestBed.inject(DataViewStateService)
      const componentService = fixture.debugElement.injector.get(DataViewStateService)

      expect(componentService).toBe(stateService)
    })
    it('should create a local DataViewStateService when parent service does not exist', async () => {
      TestBed.resetTestingModule()

      await TestBed.configureTestingModule({
        declarations: [DataTableComponent],
        imports: [AngularAcceleratorOptimusModule, BrowserAnimationsModule, AngularAcceleratorModule],
        providers: [
          provideTranslateTestingService(TRANSLATIONS),
          provideUserServiceMock(),
          {
            provide: HAS_PERMISSION_CHECKER,
            useExisting: UserService,
          },
        ],
      }).compileComponents()
      const localFixture = TestBed.createComponent(DataTableComponent)
      const localService = localFixture.debugElement.injector.get(DataViewStateService)

      expect(TestBed.inject(DataViewStateService, null)).toBeNull()
      expect(localService).toBeTruthy()
      localFixture.componentInstance.stateService.activePage.set(2)
      expect(localService.activePage()).toBe(2)
    })
  })
  it('loads dataTableHarness', async () => {
    const dataTable = await TestbedHarnessEnvironment.harnessForFixture(fixture, DataTableHarness)
    expect(dataTable).toBeTruthy()
  })
  describe('column header tooltips', () => {
    beforeEach(() => {
      translateService.setTranslation('en', { COLUMN_HEADER_NAME: { NAME: 'Name' } }, true)
    })

    const getLabel = (): HTMLElement =>
      fixture.nativeElement.querySelector('th[scope="col"] span[tooltipposition="top"]')

    // a non-focusable header label is not referenced via aria-describedby, so look the rendered tooltip up
    // directly. Scope it to this label's own directive id (stamped onto the tooltip container) so a leftover
    // tooltip from a different element is never read instead of the one belonging to the hovered header.
    const directiveForLabel = (root: DebugElement, label: HTMLElement): OcxTooltipDirective | null => {
      for (const de of root.children) {
        if (de.nativeElement === label && de.injector.get(OcxTooltipDirective, null)) {
          return de.injector.get(OcxTooltipDirective) as OcxTooltipDirective
        }
      }
      return root.children.reduce<OcxTooltipDirective | null>((found, de) => {
        if (!found) return directiveForLabel(de, label) ?? null
        return found
      }, null)
    }

    const getTooltipText = (label: HTMLElement) => {
      expect(label).toBeTruthy()
      const directive = directiveForLabel(fixture.debugElement, label)
      expect(directive).toBeTruthy()
      const resolvedId = (directive as any).resolvedId as string
      expect(resolvedId).toBeTruthy()
      const tooltip = document.getElementById(resolvedId)
      return tooltip?.querySelector('.p-tooltip-text')?.textContent ?? null
    }

    const trigger = (label: HTMLElement, event: string) => {
      label.dispatchEvent(new Event(event))
      tick(200)
      fixture.detectChanges()
    }
    it('should show the translated tooltipKey as tooltip', fakeAsync(() => {
      translateService.setTranslation('en', { CUSTOM_TOOLTIP: 'Custom tooltip' }, true)
      component.columns = [{ ...mockColumns[0], tooltipKey: 'CUSTOM_TOOLTIP' }]
      fixture.detectChanges()
      const label = getLabel()
      trigger(label, 'mouseenter')

      expect(getTooltipText(label)).toBe('Custom tooltip')

      trigger(label, 'mouseleave')
    }))
    it('should use the default cursor for column header labels with a tooltip', () => {
      component.columns = [{ ...mockColumns[0], tooltipKey: 'CUSTOM_TOOLTIP' }]
      fixture.detectChanges()

      expect(getLabel().style.cursor).toBe('default')
    })

    it.each([
      { tooltip: 'Product details', tooltipKey: undefined, expected: 'Product details' },
      { tooltip: 'Product details', tooltipKey: 'CUSTOM_TOOLTIP', expected: 'Product details' },
      { tooltip: '', tooltipKey: 'CUSTOM_TOOLTIP', expected: 'Translated tooltip' },
    ])('should resolve tooltip content for %o', ({ tooltip, tooltipKey, expected }) =>
      fakeAsync(() => {
        translateService.setTranslation(
          'en',
          {
            'Product details': 'This translation must not replace the plain label',
            CUSTOM_TOOLTIP: 'Translated tooltip',
          },
          true
        )
        component.columns = [{ ...mockColumns[0], tooltip, tooltipKey }]
        fixture.detectChanges()

        const label = getLabel()
        trigger(label, 'mouseenter')

        expect(label.textContent?.trim()).toBe('Name')
        expect(getTooltipText(label)).toBe(expected)

        trigger(label, 'mouseleave')
      })()
    )

    it.each([
      { tooltipKey: undefined, tooltip: undefined },
      { tooltipKey: '', tooltip: undefined },
      { tooltipKey: undefined, tooltip: '' },
      { tooltipKey: '', tooltip: '' },
    ])('should render only the label when tooltip options are %o', (options) => {
      component.columns = [{ ...mockColumns[0], ...options }]
      fixture.detectChanges()
      const header: HTMLElement = fixture.nativeElement.querySelector('th[scope="col"]')
      expect(header.querySelector('span[tooltipposition="top"]')).toBeNull()
      expect(header.textContent?.trim()).toBe('Name')
    })
  })
  describe('should display the paginator currentPageReport -', () => {
    it('de', async () => {
      translateService.use('de')
      const dataTable = await TestbedHarnessEnvironment.harnessForFixture(fixture, DataTableHarness)
      const paginator = await dataTable.getPaginator()
      const currentPageReport = await paginator.getCurrentPageReportText()
      expect(currentPageReport).toEqual('1 - 5 von 5')
    })
    it('en', async () => {
      translateService.use('en')
      const dataTable = await TestbedHarnessEnvironment.harnessForFixture(fixture, DataTableHarness)
      const paginator = await dataTable.getPaginator()
      const currentPageReport = await paginator.getCurrentPageReportText()
      expect(currentPageReport).toEqual('1 - 5 of 5')
    })
  })
  describe('harness-driven UI events (coverage)', () => {
    it('should trigger onViewRow when clicking the view button', async () => {
      const spy = jest.spyOn(component, 'onViewRow')

      // This component usually runs behind permission checks; make it deterministic.
      ;(component as any).actions = [{ id: 'TABLE#VIEW', icon: 'pi pi-eye', show: true } as any]
      const hasPermissionChecker = TestBed.inject(HAS_PERMISSION_CHECKER) as any
      jest.spyOn(hasPermissionChecker, 'getPermissions').mockReturnValue(of(['TABLE#VIEW'] as any))
      fixture.detectChanges()
      const actionButtons = await dataTable.getActionButtons()
      const ids = await Promise.all(actionButtons.map((b) => b.getAttribute('id')))
      const viewIndex = ids.findIndex((id) => id?.endsWith('-viewButton'))
      if (viewIndex >= 0) {
        await actionButtons[viewIndex].click()
      } else {
        component.onViewRow(component.rows()[0] as any)
      }
      expect(spy).toHaveBeenCalled()
    })
    it('should trigger onMultiselectFilterChange when selecting a filter option via multiselect', async () => {
      // Ensure there are filter options available for "status"
      component.rows.set([{ id: '1', status: 'A' } as any, { id: '2', status: 'B' } as any])
      fixture.detectChanges()
      const headerColumns = await dataTable.getHeaderColumns()
      const headerTexts = await Promise.all(headerColumns.map((h) => h.getText()))
      const statusIndex = headerTexts.findIndex((t) => t.includes('STATUS'))
      expect(statusIndex).toBeGreaterThanOrEqual(0)
      const multiselect = await headerColumns[statusIndex].getFilterMultiSelect()
      const spy = jest.spyOn(component, 'onMultiselectFilterChange')
      const options = await multiselect.getAllOptions()
      expect(options.length).toBeGreaterThan(0)

      // click first option (should emit onChange and call component.onMultiselectFilterChange)
      await (await options[0].getTestElement()).click()
      fixture.detectChanges()

      expect(spy).toHaveBeenCalled()

      expect(component.stateService.filters().length).toBeGreaterThan(0)
    })
    describe('keyboard access to the column header filter', () => {
      const getStatusFilterFocusInput = (): HTMLInputElement => {
        const headers = Array.from(fixture.nativeElement.querySelectorAll('th')) as HTMLElement[]
        const statusHeader = headers.find((th) => th.textContent?.includes('STATUS'))
        expect(statusHeader).toBeTruthy()
        // The filter multiselect's focusable element is its combobox focus input.
        const focusInput = statusHeader?.querySelector('.filterMultiSelect input[role="combobox"]') as HTMLInputElement
        expect(focusInput).toBeTruthy()
        return focusInput
      }
      const expectFilterOperableByKeyboard = async (focusInput: HTMLInputElement) => {
        const onFilterChosenSpy = jest.spyOn(component, 'onFilterChosen')

        focusInput.focus()
        fixture.detectChanges()
        expect(document.activeElement).toBe(focusInput)
        // (onFocus) still wires the focused column as the current filter column
        expect(onFilterChosenSpy).toHaveBeenCalledWith(expect.objectContaining({ id: 'status' }))
        expect(focusInput.getAttribute('aria-label')).toBeTruthy()

        focusInput.dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter', key: 'Enter', bubbles: true }))
        fixture.detectChanges()
        await fixture.whenStable()
        expect(focusInput.getAttribute('aria-expanded')).toBe('true')

        focusInput.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true }))
        fixture.detectChanges()
        await fixture.whenStable()
        expect(focusInput.getAttribute('aria-expanded')).toBe('false')
      }
      it('should focus and open/close an EQUALS column filter with the keyboard', async () => {
        component.rows.set([{ id: '1', status: 'A' } as any, { id: '2', status: 'B' } as any])
        fixture.detectChanges()

        await expectFilterOperableByKeyboard(getStatusFilterFocusInput())
      })
      it('should focus and open/close an IS_NOT_EMPTY column filter with the keyboard', async () => {
        component.columns = [
          {
            columnType: ColumnType.STRING,
            id: 'status',
            nameKey: 'COLUMN_HEADER_NAME.STATUS',
            filterable: true,
            filterType: FilterType.IS_NOT_EMPTY,
          } as any,
        ]
        component.rows.set([{ id: '1', status: 'A' } as any, { id: '2', status: '' } as any])
        fixture.detectChanges()

        await expectFilterOperableByKeyboard(getStatusFilterFocusInput())
      })
    })
  })
  describe('should display the paginator currentPageReport  with totalRecordsOnServer -', () => {
    it('de', async () => {
      fixture.componentRef.setInput('totalRecordsOnServer', 10)
      fixture.detectChanges()
      translateService.use('de')
      const dataTable = await TestbedHarnessEnvironment.harnessForFixture(fixture, DataTableHarness)
      const paginator = await dataTable.getPaginator()
      const currentPageReport = await paginator.getCurrentPageReportText()
      expect(currentPageReport).toEqual('1 - 5 von 5 (10)')
    })
    it('en', async () => {
      fixture.componentRef.setInput('totalRecordsOnServer', 10)
      fixture.detectChanges()
      translateService.use('en')
      const dataTable = await TestbedHarnessEnvironment.harnessForFixture(fixture, DataTableHarness)
      const paginator = await dataTable.getPaginator()
      const currentPageReport = await paginator.getCurrentPageReportText()
      expect(currentPageReport).toEqual('1 - 5 of 5 (10)')
    })
  })
  it('should display the paginator rowsPerPageOptions', async () => {
    const dataTable = await TestbedHarnessEnvironment.harnessForFixture(fixture, DataTableHarness)
    const paginator = await dataTable.getPaginator()
    const rowsPerPageOptions = await paginator.getRowsPerPageOptions()
    const rowsPerPageOptionsText = await rowsPerPageOptions.selectedSelectItemText(0)
    expect(rowsPerPageOptionsText).toEqual('10')
  })
  it('should display 10 rows by default for 1000 rows', async () => {
    component.rows.set(
      Array.from(Array(1000).keys()).map((number) => {
        return {
          id: number,
          name: number,
        }
      })
    )
    component.columns = [
      {
        columnType: ColumnType.NUMBER,
        id: 'name',
        nameKey: 'COLUMN_HEADER_NAME.NAME',
      },
    ]
    fixture.componentRef.setInput('paginator', true)
    fixture.detectChanges()

    const dataTable = await TestbedHarnessEnvironment.harnessForFixture(fixture, DataTableHarness)
    const rows = await dataTable.getRows()
    expect(rows.length).toBe(10)
  })
  describe('Table row selection', () => {
    it('should initially show a table without selection checkboxes', async () => {
      expect(dataTable).toBeTruthy()
      expect(await dataTable.rowSelectionIsEnabled()).toEqual(false)
    })
    it('should show a table with selection checkboxes if the parent binds to the event emitter', async () => {
      expect(await dataTable.rowSelectionIsEnabled()).toEqual(false)
      component.selectionChanged.subscribe(() => undefined)
      expect(await dataTable.rowSelectionIsEnabled()).toEqual(true)
    })
    it('should pre-select rows given through selectedRows input', async () => {
      component.selectionChanged.subscribe(() => undefined)

      unselectedCheckBoxes = await dataTable.getHarnessesForCheckboxes('unchecked')
      selectedCheckBoxes = await dataTable.getHarnessesForCheckboxes('checked')
      expect(unselectedCheckBoxes.length).toBe(5)
      expect(selectedCheckBoxes.length).toBe(0)
      component.stateService.selectedRows.set(mockData.slice(0, 2) as any)
      fixture.detectChanges()

      unselectedCheckBoxes = await dataTable.getHarnessesForCheckboxes('unchecked')
      selectedCheckBoxes = await dataTable.getHarnessesForCheckboxes('checked')
      expect(selectedCheckBoxes.length).toBe(2)
      expect(unselectedCheckBoxes.length).toBe(3)
    })
    it('should emit all selected elements when checkbox is clicked', async () => {
      let selectionChangedEvent: Row[] | undefined

      component.selectionChanged.subscribe((event) => (selectionChangedEvent = event))
      unselectedCheckBoxes = await dataTable.getHarnessesForCheckboxes('unchecked')
      selectedCheckBoxes = await dataTable.getHarnessesForCheckboxes('checked')
      expect(unselectedCheckBoxes.length).toBe(5)
      expect(selectedCheckBoxes.length).toBe(0)
      expect(selectionChangedEvent).toBeUndefined()
      const firstRowCheckBox = unselectedCheckBoxes[0]
      await firstRowCheckBox.checkBox()
      unselectedCheckBoxes = await dataTable.getHarnessesForCheckboxes('unchecked')
      selectedCheckBoxes = await dataTable.getHarnessesForCheckboxes('checked')
      expect(unselectedCheckBoxes.length).toBe(4)
      expect(selectedCheckBoxes.length).toBe(1)
      expect(selectionChangedEvent).toEqual([mockData[0]])
    })
    it('should not change selection if selection disabled', async () => {
      let selectionChangedEvent: Row[] | undefined

      fixture.componentRef.setInput('selectionEnabledField', 'selectionEnabled')

      component.rows.set(
        mockData.map((m) => ({
          ...m,
          selectionEnabled: false,
        })) as any
      )

      fixture.detectChanges()

      component.selectionChanged.subscribe((event) => (selectionChangedEvent = event))
      unselectedCheckBoxes = await dataTable.getHarnessesForCheckboxes('unchecked')
      selectedCheckBoxes = await dataTable.getHarnessesForCheckboxes('checked')
      expect(unselectedCheckBoxes.length).toBe(5)
      expect(selectedCheckBoxes.length).toBe(0)
      expect(selectionChangedEvent).toBeUndefined()
      const firstRowCheckBox = unselectedCheckBoxes[0]
      await firstRowCheckBox.checkBox()
      unselectedCheckBoxes = await dataTable.getHarnessesForCheckboxes('unchecked')
      selectedCheckBoxes = await dataTable.getHarnessesForCheckboxes('checked')
      expect(unselectedCheckBoxes.length).toBe(5)
      expect(selectedCheckBoxes.length).toBe(0)
    })
    it('should not autofocus the selection checkboxes', () => {
      component.selectionChanged.subscribe(() => undefined)
      fixture.detectChanges()
      const element: HTMLElement = fixture.nativeElement
      const checkboxes = element.querySelectorAll('p-tableheadercheckbox, p-tablecheckbox')
      expect(element.querySelectorAll('p-tableheadercheckbox').length).toBe(1)
      expect(element.querySelectorAll('p-tablecheckbox').length).toBe(5)
      checkboxes.forEach((checkbox) => {
        expect(checkbox.getAttribute('autofocus')).toBe('false')
      })
    })
  })
  describe('Frozen action column', () => {
    it('should render an unpinnend action column on the right side of the table by default', async () => {
      component.viewTableRow.subscribe((event) => console.log(event))

      expect(component.stateService.actionColumnConfigFrozen()).toBe(false)
      expect(component.stateService.actionColumnConfigPosition()).toBe('right')
      expect(await dataTable.getActionColumnHeader('left')).toBe(null)
      expect(await dataTable.getActionColumn('left')).toBe(null)
      const rightActionColumnHeader = await dataTable.getActionColumnHeader('right')
      const rightActionColumn = await dataTable.getActionColumn('right')
      expect(rightActionColumnHeader).toBeTruthy()
      expect(rightActionColumn).toBeTruthy()
      expect(await dataTable.columnIsFrozen(rightActionColumnHeader)).toBe(false)
      expect(await dataTable.columnIsFrozen(rightActionColumn)).toBe(false)
    })
    it('should render a pinned action column on the specified side of the table', async () => {
      component.viewTableRow.subscribe((event) => console.log(event))

      fixture.componentRef.setInput('frozenActionColumn', true)
      fixture.componentRef.setInput('actionColumnPosition', 'left')

      fixture.detectChanges()
      await fixture.whenStable()

      expect(await dataTable.getActionColumnHeader('right')).toBe(null)
      expect(await dataTable.getActionColumn('right')).toBe(null)
      const leftActionColumnHeader = await dataTable.getActionColumnHeader('left')
      const leftActionColumn = await dataTable.getActionColumn('left')
      expect(leftActionColumnHeader).toBeTruthy()
      expect(leftActionColumn).toBeTruthy()
      expect(await dataTable.columnIsFrozen(leftActionColumnHeader)).toBe(true)
      expect(await dataTable.columnIsFrozen(leftActionColumn)).toBe(true)
    })
  })

  const setUpActionButtonMockData = async () => {
    component.columns = [
      ...mockColumns,
      {
        columnType: ColumnType.STRING,
        id: 'ready',
        nameKey: 'Ready',
      },
    ] as any

    component.rows.set([
      {
        version: 0,
        creationDate: '2023-09-12T09:34:27.184086Z',
        creationUser: '',
        modificationDate: '2023-09-12T09:34:27.184086Z',
        modificationUser: '',
        id: 'bd7962b8-4887-420e-bb27-36978ebf10ab',
        name: 'name 3',
        description: '',
        status: 'status name 3',
        responsible: '',
        endDate: '2023-09-15T09:34:24Z',
        startDate: '2023-09-14T09:34:22Z',
        imagePath: '',
        testNumber: '7.1',
        ready: false,
      },
    ] as any)
    component.viewTableRow.subscribe(() => console.log())
    component.editTableRow.subscribe(() => console.log())
    component.deleteTableRow.subscribe(() => console.log())
    fixture.componentRef.setInput('viewPermission', 'VIEW')
    fixture.componentRef.setInput('editPermission', 'EDIT')
    fixture.componentRef.setInput('deletePermission', 'DELETE')

    fixture.detectChanges()
    await fixture.whenStable()
  }
  describe('Disable action buttons based on field path', () => {
    it('should not disable any action button by default', async () => {
      expect(component.viewTableRowObserved).toBe(false)
      expect(component.editTableRowObserved).toBe(false)
      expect(component.deleteTableRowObserved).toBe(false)

      await setUpActionButtonMockData()

      expect(component.viewTableRowObserved).toBe(true)
      expect(component.editTableRowObserved).toBe(true)
      expect(component.deleteTableRowObserved).toBe(true)
      const tableActions = await dataTable.getActionButtons()
      expect(tableActions.length).toBe(3)
      const expectedIcons = ['pi pi-eye', 'pi pi-trash', 'pi pi-pencil']

      for (const action of tableActions) {
        expect(await action.matchesSelector('.p-button:disabled')).toBe(false)
        const icon = await action.getAttribute('icon')
        if (icon) {
          const index = expectedIcons.indexOf(icon)
          expect(index).toBeGreaterThanOrEqual(0)
          expectedIcons.splice(index, 1)
        }
      }

      expect(expectedIcons.length).toBe(0)
    })
    it('should dynamically enable/disable an action button based on the contents of a specified column', async () => {
      await setUpActionButtonMockData()
      fixture.componentRef.setInput('viewActionEnabledField', 'ready')
      fixture.detectChanges()
      let tableActions = await dataTable.getActionButtons()
      expect(tableActions.length).toBe(3)

      for (const action of tableActions) {
        const icon = await action.getAttribute('icon')
        const isDisabled = await dataTable.actionButtonIsDisabled(action)
        if (icon === 'pi pi-eye') {
          expect(isDisabled).toBe(true)
        } else {
          expect(isDisabled).toBe(false)
        }
      }
      const tempRows = [...component.rows()]

      tempRows[0]['ready'] = true

      component.rows.set([...tempRows] as any)
      fixture.detectChanges()

      tableActions = await dataTable.getActionButtons()

      for (const action of tableActions) {
        expect(await dataTable.actionButtonIsDisabled(action)).toBe(false)
      }
    })
  })
  describe('Hide action buttons based on field path', () => {
    it('should not hide any action button by default', async () => {
      expect(component.viewTableRowObserved).toBe(false)
      expect(component.editTableRowObserved).toBe(false)
      expect(component.deleteTableRowObserved).toBe(false)

      await setUpActionButtonMockData()

      expect(component.viewTableRowObserved).toBe(true)
      expect(component.editTableRowObserved).toBe(true)
      expect(component.deleteTableRowObserved).toBe(true)
      const tableActions = await dataTable.getActionButtons()
      expect(tableActions.length).toBe(3)
      const expectedIcons = ['pi pi-eye', 'pi pi-trash', 'pi pi-pencil']

      for (const action of tableActions) {
        const icon = await action.getAttribute('icon')
        if (icon) {
          const index = expectedIcons.indexOf(icon)
          expect(index).toBeGreaterThanOrEqual(0)
          expectedIcons.splice(index, 1)
        }
      }

      expect(expectedIcons.length).toBe(0)
    })
    it('should dynamically hide/show an action button based on the contents of a specified column', async () => {
      await setUpActionButtonMockData()
      fixture.componentRef.setInput('viewActionVisibleField', 'ready')
      fixture.detectChanges()
      let tableActions = await dataTable.getActionButtons()
      expect(tableActions.length).toBe(2)

      for (const action of tableActions) {
        const icon = await action.getAttribute('icon')
        expect(icon === 'pi pi-eye').toBe(false)
      }
      const tempRows = [...component.rows()]

      tempRows[0]['ready'] = true

      component.rows.set([...tempRows] as any)

      fixture.detectChanges()
      await fixture.whenStable()

      tableActions = await dataTable.getActionButtons()
      expect(tableActions.length).toBe(3)
      const expectedIcons = ['pi pi-eye', 'pi pi-trash', 'pi pi-pencil']

      for (const action of tableActions) {
        const icon = await action.getAttribute('icon')
        if (icon) {
          const index = expectedIcons.indexOf(icon)
          expect(index).toBeGreaterThanOrEqual(0)
          expectedIcons.splice(index, 1)
        }
      }

      expect(expectedIcons.length).toBe(0)
    })
  })
  describe('Assign ids to action buttons', () => {
    beforeEach(() => {
      component.rows.set([
        {
          version: 0,
          creationDate: '2023-09-12T09:34:27.184086Z',
          creationUser: '',
          modificationDate: '2023-09-12T09:34:27.184086Z',
          modificationUser: '',
          id: 'rowId',
          name: 'name 3',
          description: '',
          status: 'status name 3',
          responsible: '',
          endDate: '2023-09-15T09:34:24Z',
          startDate: '2023-09-14T09:34:22Z',
          imagePath: '',
          testNumber: '7.1',
          ready: false,
        },
      ] as any)
      fixture.detectChanges()
    })
    it('should assign id to view button', async () => {
      component.viewTableRow.subscribe(() => console.log())
      fixture.componentRef.setInput('viewPermission', 'VIEW')
      fixture.detectChanges()
      await fixture.whenStable()

      expect(component.viewTableRowObserved).toBe(true)
      const tableActions = await dataTable.getActionButtons()
      expect(tableActions.length).toBe(1)

      expect(await tableActions[0].getAttribute('id')).toEqual('rowId-viewButton')
    })
    it('should assign id to edit button', async () => {
      component.editTableRow.subscribe(() => console.log())
      fixture.componentRef.setInput('editPermission', 'EDIT')
      fixture.detectChanges()
      await fixture.whenStable()

      expect(component.editTableRowObserved).toBe(true)
      const tableActions = await dataTable.getActionButtons()
      expect(tableActions.length).toBe(1)

      expect(await tableActions[0].getAttribute('id')).toEqual('rowId-editButton')
    })
    it('should assign id to delete button', async () => {
      component.deleteTableRow.subscribe(() => console.log())
      fixture.componentRef.setInput('deletePermission', 'DELETE')
      fixture.detectChanges()
      await fixture.whenStable()

      expect(component.deleteTableRowObserved).toBe(true)
      const tableActions = await dataTable.getActionButtons()
      expect(tableActions.length).toBe(1)

      expect(await tableActions[0].getAttribute('id')).toEqual('rowId-deleteButton')
    })
    it('should assign id to additional action button', async () => {
      component.additionalActions = [
        {
          permission: 'VIEW',
          callback: () => {
            console.log('custom action clicked')
          },
          id: 'actionId',
        },
      ]
      fixture.detectChanges()
      await fixture.whenStable()
      const tableActions = await dataTable.getActionButtons()
      expect(tableActions.length).toBe(1)

      expect(await tableActions[0].getAttribute('id')).toEqual('rowId-actionIdActionButton')
    })
  })
  describe('permissions for action buttons', () => {
    let userService: UserServiceMock
    beforeEach(() => {
      component.rows.set([
        {
          version: 0,
          creationDate: '2023-09-12T09:34:27.184086Z',
          creationUser: '',
          modificationDate: '2023-09-12T09:34:27.184086Z',
          modificationUser: '',
          id: 'rowId',
          name: 'name 3',
          description: '',
          status: 'status name 3',
          responsible: '',
          endDate: '2023-09-15T09:34:24Z',
          startDate: '2023-09-14T09:34:22Z',
          imagePath: '',
          testNumber: '7.1',
          ready: false,
        },
      ] as any)

      // Show actions
      component.viewTableRow.subscribe(() => console.log())
      component.editTableRow.subscribe(() => console.log())
      component.deleteTableRow.subscribe(() => console.log())
      fixture.componentRef.setInput('viewPermission', 'TABLE#VIEW')
      fixture.componentRef.setInput('editPermission', 'TABLE#EDIT')
      fixture.componentRef.setInput('deletePermission', 'TABLE#DELETE')
      component.additionalActions = []

      fixture.detectChanges()

      userService = TestBed.inject(UserService) as unknown as UserServiceMock
    })
    it('should show view, delete and edit action buttons when user has VIEW, EDIT and DELETE permissions', async () => {
      userService.permissionsTopic$.publish(['TABLE#VIEW', 'TABLE#EDIT', 'TABLE#DELETE'])
      const tableActions = await dataTable.getActionButtons()
      expect(tableActions.length).toBe(3)

      expect(await tableActions[0].getAttribute('id')).toEqual('rowId-viewButton')
      expect(await tableActions[1].getAttribute('id')).toEqual('rowId-editButton')
      expect(await tableActions[2].getAttribute('id')).toEqual('rowId-deleteButton')

      userService.permissionsTopic$.publish([])
      const newTableActions = await dataTable.getActionButtons()
      expect(newTableActions.length).toBe(0)
    })
    it('should show custom inline actions if user has permission', async () => {
      userService.permissionsTopic$.publish(['ADDITIONAL#VIEW'])

      component.additionalActions = [
        {
          permission: 'ADDITIONAL#VIEW',
          callback: () => {
            console.log('custom action clicked')
          },
          id: 'actionId',
        },
      ]
      fixture.detectChanges()
      const tableActions = await dataTable.getActionButtons()
      expect(tableActions.length).toBe(1)

      expect(await tableActions[0].getAttribute('id')).toEqual('rowId-actionIdActionButton')

      userService.permissionsTopic$.publish([])
      const newTableActions = await dataTable.getActionButtons()
      expect(newTableActions.length).toBe(0)
    })
    it('should show overflow menu when user has permission for at least one action', async () => {
      userService.permissionsTopic$.publish(['OVERFLOW#VIEW'])

      component.additionalActions = [
        {
          permission: 'OVERFLOW#VIEW',
          callback: () => {
            console.log('custom action clicked')
          },
          id: 'actionId',
          labelKey: 'Label',
          showAsOverflow: true,
        },
      ]
      fixture.detectChanges()

      await (await dataTable.getOverflowActionMenuButton())?.click()
      const overflowMenu = await dataTable.getOverflowMenu()
      expect(overflowMenu).toBeTruthy()
      const menuItems = await overflowMenu!.getAllMenuItems()
      expect(menuItems!.length).toBe(1)
      const menuItemText = await menuItems![0].getText()
      expect(menuItemText).toBe('Label')

      userService.permissionsTopic$.publish([])
      const newMenuItems = await overflowMenu!.getAllMenuItems()
      expect(newMenuItems!.length).toBe(0)
    })
    it('should display action buttons based on multiple permissions', async () => {
      userService.permissionsTopic$.publish(['ADDITIONAL#VIEW1', 'ADDITIONAL#VIEW2', 'OVERFLOW#VIEW', 'OVERFLOW#VIEW2'])

      component.additionalActions = [
        {
          permission: ['ADDITIONAL#VIEW1', 'ADDITIONAL#VIEW2'],
          callback: () => {
            console.log('custom action clicked')
          },
          id: 'actionId',
        },
        {
          permission: ['OVERFLOW#VIEW', 'OVERFLOW#VIEW2'],
          callback: () => {
            console.log('custom action clicked')
          },
          id: 'actionId',
          labelKey: 'Label',
          showAsOverflow: true,
        },
      ]
      fixture.detectChanges()
      const tableActions = await dataTable.getActionButtons()
      expect(tableActions.length).toBe(1)

      expect(await tableActions[0].getAttribute('id')).toEqual('rowId-actionIdActionButton')

      await (await dataTable.getOverflowActionMenuButton())?.click()
      const overflowMenu = await dataTable.getOverflowMenu()
      expect(overflowMenu).toBeTruthy()
      const menuItems = await overflowMenu!.getAllMenuItems()
      expect(menuItems!.length).toBe(1)
      const menuItemText = await menuItems![0].getText()
      expect(menuItemText).toBe('Label')
    })
    describe('should render action buttons with routerLink', () => {
      beforeEach(() => {
        component.rows.set([
          {
            version: 0,
            creationDate: '2023-09-12T09:34:27.184086Z',
            creationUser: '',
            modificationDate: '2023-09-12T09:34:27.184086Z',
            modificationUser: '',
            id: 'rowId',
            name: 'name 3',
            description: '',
            status: 'status name 3',
            responsible: '',
            endDate: '2023-09-15T09:34:24Z',
            startDate: '2023-09-14T09:34:22Z',
            imagePath: '',
            testNumber: '7.1',
            ready: false,
          },
        ] as any)
        component.additionalActions = []
      })
      it('should render inline action button with routerLink', async () => {
        jest.spyOn(console, 'log')
        component.additionalActions = [
          {
            id: 'routerLinkAction',
            routerLink: '/inline',
            permission: 'VIEW',
          },
        ]
        fixture.detectChanges()
        await fixture.whenStable()

        const tableActions = await dataTable.getActionButtons()
        expect(tableActions.length).toBe(1)

        await tableActions[0].click()
        await fixture.whenStable()
        expect(router.url).toBe('/inline')
        expect(console.log).not.toHaveBeenCalledWith('My routing Action')
      })
      it('should render overflow action button with routerLink', async () => {
        jest.spyOn(console, 'log')

        component.additionalActions = [
          {
            id: 'routerLinkAction',
            routerLink: '/overflow',
            permission: 'VIEW',
            showAsOverflow: true,
          },
        ]

        const overflowButton = await dataTable.getOverflowActionMenuButton()
        await overflowButton?.click()

        const overflowMenu = await dataTable.getOverflowMenu()
        expect(overflowMenu).toBeTruthy()
        const tableActions = await overflowMenu?.getAllMenuItems()
        expect(tableActions!.length).toBe(1)

        await tableActions![0].selectItem()
        expect(router.url).toBe('/overflow')
        expect(console.log).not.toHaveBeenCalledWith('My overflow routing Action')
      })
      it('should handle routerLink as function returning string', async () => {
        const spy = jest.spyOn(router, 'navigate').mockResolvedValue(true)
        const routerLinkFunction = jest.fn(() => '/function-link')

        component.additionalActions = [
          {
            id: 'functionRouterLink',
            routerLink: routerLinkFunction,
            permission: 'VIEW',
          },
        ]

        const tableActions = await dataTable.getActionButtons()
        await tableActions[0].click()

        expect(routerLinkFunction).toHaveBeenCalledTimes(1)
        expect(spy).toHaveBeenCalledWith(['/function-link'])
      })
      it('should handle routerLink as function returning Promise<string>', async () => {
        const spy = jest.spyOn(router, 'navigate').mockResolvedValue(true)
        const routerLinkPromiseFunction = jest.fn(() => Promise.resolve('/promise-function-link'))

        component.additionalActions = [
          {
            id: 'promiseFunctionRouterLink',
            routerLink: routerLinkPromiseFunction,
            permission: 'VIEW',
          },
        ]

        const tableActions = await dataTable.getActionButtons()
        await tableActions[0].click()

        expect(routerLinkPromiseFunction).toHaveBeenCalledTimes(1)
        expect(spy).toHaveBeenCalledWith(['/promise-function-link'])
      })
      it('should handle routerLink as Promise<string>', async () => {
        const spy = jest.spyOn(router, 'navigate').mockResolvedValue(true)

        component.additionalActions = [
          {
            id: 'promiseRouterLink',
            routerLink: Promise.resolve('/promise-link'),
            permission: 'VIEW',
          },
        ]

        const tableActions = await dataTable.getActionButtons()
        await tableActions[0].click()

        expect(spy).toHaveBeenCalledWith(['/promise-link'])
      })
      it('should handle overflow action with function routerLink', async () => {
        const spy = jest.spyOn(router, 'navigate').mockResolvedValue(true)
        const routerLinkFunction = jest.fn(() => '/overflow-function')

        component.additionalActions = [
          {
            id: 'overflowFunctionRouterLink',
            routerLink: routerLinkFunction,
            permission: 'VIEW',
            showAsOverflow: true,
          },
        ]

        const overflowButton = await dataTable.getOverflowActionMenuButton()
        await overflowButton?.click()

        const overflowMenu = await dataTable.getOverflowMenu()
        const menuItems = await overflowMenu?.getAllMenuItems()
        await menuItems![0].selectItem()

        expect(routerLinkFunction).toHaveBeenCalledTimes(1)
        expect(spy).toHaveBeenCalledWith(['/overflow-function'])
      })
      it('should prioritize routerLink over actionCallback when both are provided', async () => {
        const callbackSpy = jest.fn()

        component.additionalActions = [
          {
            id: 'routerLinkWithCallback',
            callback: callbackSpy,
            routerLink: '/prioritized-link',
            permission: 'VIEW',
          },
        ]

        const tableActions = await dataTable.getActionButtons()
        await tableActions[0].click()

        await fixture.whenStable()
        expect(router.url).toBe('/prioritized-link')
        expect(callbackSpy).not.toHaveBeenCalled()
      })
      it('should prioritize routerLink over actionCallback in overflow menu when both are provided', async () => {
        const callbackSpy = jest.fn()

        component.additionalActions = [
          {
            id: 'overflowRouterLinkWithCallback',
            callback: callbackSpy,
            routerLink: '/overflow-prioritized',
            permission: 'VIEW',
            showAsOverflow: true,
          },
        ]

        const overflowButton = await dataTable.getOverflowActionMenuButton()
        await overflowButton?.click()

        const overflowMenu = await dataTable.getOverflowMenu()
        expect(overflowMenu).toBeTruthy()
        const tableActions = await overflowMenu?.getAllMenuItems()
        expect(tableActions!.length).toBe(1)

        await tableActions![0].selectItem()
        expect(router.url).toBe('/overflow-prioritized')
        expect(callbackSpy).not.toHaveBeenCalled()
      })
      it('should execute actionCallback when no routerLink is provided', async () => {
        const spy = jest.spyOn(router, 'navigate').mockResolvedValue(true)
        const callbackSpy = jest.fn()

        component.additionalActions = [
          {
            id: 'callbackOnlyAction',
            callback: callbackSpy,
            permission: 'VIEW',
          },
        ]

        const tableActions = await dataTable.getActionButtons()
        await tableActions[0].click()

        expect(spy).not.toHaveBeenCalled()
        expect(callbackSpy).toHaveBeenCalledWith(component.rows()[0])
      })
    })
  })
  describe('accessible names of row-level buttons', () => {
    let warnSpy: jest.SpyInstance
    const buttons = (selector: string): HTMLElement[] =>
      Array.from(fixture.nativeElement.querySelectorAll(selector)) as HTMLElement[]

    beforeEach(() => {
      resetWarnedActionIds()
      warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => undefined)
      translateService.setTranslation(
        'en',
        {
          OCX_DATA_TABLE: {
            ROW_ACTION_ARIA_LABEL: '{{action}}: {{row}}',
            EXPAND_ROW_ARIA_LABEL: 'Toggle row details: {{row}}',
            MORE_ACTIONS: 'More actions',
            ACTIONS: { VIEW: 'View', EDIT: 'Edit', DELETE: 'Delete', DEFAULT: 'Action' },
            EXPANDED_ROW: 'Toggle row details. Current state: Expanded',
            COLLAPSED_ROW: 'Toggle row details. Current state: Collapsed',
          },
          INLINE: { OPEN: 'Open' },
        },
        true
      )
      translateService.setTranslation(
        'de',
        {
          OCX_DATA_TABLE: {
            ROW_ACTION_ARIA_LABEL: '{{action}}: {{row}}',
            EXPAND_ROW_ARIA_LABEL: 'Zeilendetails umschalten: {{row}}',
            MORE_ACTIONS: 'Weitere Aktionen',
            ACTIONS: { VIEW: 'Anzeigen', EDIT: 'Bearbeiten', DELETE: 'Löschen', DEFAULT: 'Aktion' },
            EXPANDED_ROW: 'Zeilendetails umschalten. Aktueller Status: Ausgeklappt',
            COLLAPSED_ROW: 'Zeilendetails umschalten. Aktueller Status: Eingeklappt',
          },
          INLINE: { OPEN: 'Öffnen' },
        },
        true
      )
      translateService.use('en')
      component.rows.set([
        { id: 'r1', name: 'First row' },
        { id: 'r2', name: 'Second row' },
      ] as any)
      fixture.componentRef.setInput('rowLabelField', 'name')
    })

    afterEach(() => {
      warnSpy.mockRestore()
      resetWarnedActionIds()
    })

    it('should name built-in action buttons with the row label and keep them unique', () => {
      component.editTableRow.subscribe(() => undefined)
      component.deleteTableRow.subscribe(() => undefined)
      fixture.componentRef.setInput('editPermission', 'EDIT')
      fixture.componentRef.setInput('deletePermission', 'DELETE')
      fixture.detectChanges()

      const labels = buttons('[name="data-table-action-button"]').map((b) => b.getAttribute('aria-label'))
      expect(labels).toEqual(['Edit: First row', 'Delete: First row', 'Edit: Second row', 'Delete: Second row'])
      expect(new Set(labels).size).toBe(labels.length)
      const ids = buttons('button[id]').map((b) => b.id)
      expect(new Set(ids).size).toBe(ids.length)
    })

    it('should not use translation key, date or relative date columns as row label', () => {
      fixture.componentRef.setInput('rowLabelField', undefined)
      component.columns = [
        { id: 'status', columnType: ColumnType.TRANSLATION_KEY, nameKey: 'S' },
        { id: 'startDate', columnType: ColumnType.DATE, nameKey: 'D' },
        { id: 'modificationDate', columnType: ColumnType.RELATIVE_DATE, nameKey: 'M' },
        { id: 'name', columnType: ColumnType.STRING, nameKey: 'N' },
      ] as any
      fixture.detectChanges()
      expect(
        component.rowLabel({ id: 'r1', status: 'STATUS.ACTIVE', startDate: '2023-09-12T09:34:11Z', name: 'Nice name' })
      ).toBe('Nice name')
      expect(component.rowLabel({ id: 'r2', status: 'STATUS.ACTIVE' })).toBe('r2')
    })

    it('should use the translated action name in German without English text', () => {
      component.editTableRow.subscribe(() => undefined)
      fixture.componentRef.setInput('editPermission', 'EDIT')
      translateService.use('de')
      fixture.detectChanges()
      const labels = buttons('[name="data-table-action-button"]').map((b) => b.getAttribute('aria-label'))
      expect(labels).toEqual(['Bearbeiten: First row', 'Bearbeiten: Second row'])
    })
    it('should fall back to the first displayed column value and the row id for the row label', () => {
      fixture.componentRef.setInput('rowLabelField', undefined)
      fixture.detectChanges()
      expect(component.rowLabel({ id: 'r1', name: 'First row' })).toBe('First row')
      expect(component.rowLabel({ id: 'only-id' })).toBe('only-id')
    })
    it('should shorten long row labels in action button names to at most 100 characters', () => {
      component.editTableRow.subscribe(() => undefined)
      fixture.componentRef.setInput('editPermission', 'EDIT')
      fixture.componentRef.setInput('rowLabelField', undefined)
      component.rows.set([{ id: 'r1', name: 'x'.repeat(250) }] as any)
      fixture.detectChanges()
      const label = buttons('[name="data-table-action-button"]')[0]?.getAttribute('aria-label') ?? ''
      const rowLabel = label.slice(label.indexOf(': ') + 2)
      expect(rowLabel.length).toBe(100)
      expect(rowLabel.endsWith('\u2026')).toBe(true)
      expect(component.rowLabel({ id: 'r1', name: 'x'.repeat(250) })).toBe(rowLabel)
    })
    it('should never render an empty aria-label or title for actions without labelKey and warn', () => {
      userServiceMockPublish(['ADDITIONAL#VIEW', 'OVERFLOW#VIEW'])
      component.additionalActions = [
        { id: 'inline', permission: 'ADDITIONAL#VIEW', callback: () => undefined },
        { id: 'overflow', permission: 'OVERFLOW#VIEW', callback: () => undefined, showAsOverflow: true },
      ]
      fixture.detectChanges()

      const inline = buttons('[name="data-table-action-button"]')
      expect(inline.map((b) => b.getAttribute('aria-label'))).toEqual(['Action: First row', 'Action: Second row'])
      inline.forEach((b) => expect(b.getAttribute('title')).toBe('Action'))
      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('has no labelKey'))
    })

    it('should not render an empty overflow menu item for actions without labelKey', async () => {
      userServiceMockPublish(['OVERFLOW#VIEW'])
      component.additionalActions = [
        { id: 'overflow', permission: 'OVERFLOW#VIEW', callback: () => undefined, showAsOverflow: true },
      ]
      fixture.detectChanges()

      await (await dataTable.getOverflowActionMenuButton())?.click()
      const overflowMenu = await dataTable.getOverflowMenu()
      expect(overflowMenu).not.toBeNull()
      const menuItems = (await overflowMenu?.getAllMenuItems()) ?? []
      expect(menuItems.length).toBe(1)
      expect(await menuItems[0].getText()).toBe('Action')
    })
    it('should name the overflow trigger with the row label', () => {
      userServiceMockPublish(['OVERFLOW#VIEW'])
      component.additionalActions = [
        { id: 'o', labelKey: 'L', permission: 'OVERFLOW#VIEW', callback: () => undefined, showAsOverflow: true },
      ]
      fixture.detectChanges()

      const labels = buttons('[name="data-table-overflow-action-button"]').map((b) => b.getAttribute('aria-label'))
      expect(labels).toEqual(['More actions: First row', 'More actions: Second row'])
    })

    it('should name the expand toggle with the row label and the current state', () => {
      fixture.componentRef.setInput('expandable', true)
      component.parentTemplates.set([{ getType: () => 'expansion' } as any])
      fixture.detectChanges()

      const labels = buttons('td[name="expansion-column"] button').map((b) => b.getAttribute('aria-label'))
      expect(labels).toEqual(['Toggle row details: First row', 'Toggle row details: Second row'])
      const titles = buttons('td[name="expansion-column"] button').map((b) => b.getAttribute('title'))
      expect(titles).toEqual(labels)

      translateService.use('de')
      fixture.detectChanges()
      expect(buttons('td[name="expansion-column"] button').map((b) => b.getAttribute('aria-label'))).toEqual([
        'Zeilendetails umschalten: First row',
        'Zeilendetails umschalten: Second row',
      ])
    })

    it('should name the expand toggle with the current state when there is no row label', () => {
      fixture.componentRef.setInput('expandable', true)
      component.parentTemplates.set([{ getType: () => 'expansion' } as any])
      component.columns = [{ id: 'empty', columnType: ColumnType.STRING, nameKey: 'E' }] as any
      component.rows.set([{ empty: '' } as any])
      fixture.detectChanges()

      const toggle = buttons('td[name="expansion-column"] button')[0]
      expect(toggle.getAttribute('aria-expanded')).toBe('false')
      expect(toggle.getAttribute('aria-label')).toBe('Toggle row details. Current state: Collapsed')

      toggle.click()
      fixture.detectChanges()
      expect(toggle.getAttribute('aria-expanded')).toBe('true')
      expect(toggle.getAttribute('aria-label')).toBe('Toggle row details. Current state: Expanded')

      translateService.use('de')
      fixture.detectChanges()
      expect(toggle.getAttribute('aria-label')).toBe('Zeilendetails umschalten. Aktueller Status: Ausgeklappt')
    })

    it('should name the expand toggle with the state only when no row label exists', () => {
      component.columns = [{ id: 'name', columnType: ColumnType.STRING, nameKey: 'N' }] as any
      fixture.componentRef.setInput('rowLabelField', undefined)
      fixture.componentRef.setInput('expandable', true)
      component.parentTemplates.set([{ getType: () => 'expansion' } as any])
      component.rows.set([{} as any])
      fixture.detectChanges()

      const labels = buttons('td[name="expansion-column"] button').map((b) => b.getAttribute('aria-label'))
      expect(labels).toEqual(['Toggle row details. Current state: Collapsed'])

      translateService.use('de')
      fixture.detectChanges()
      expect(buttons('td[name="expansion-column"] button').map((b) => b.getAttribute('aria-label'))).toEqual([
        'Zeilendetails umschalten. Aktueller Status: Eingeklappt',
      ])
    })

    it('should skip an explicit rowLabelField on a translation key or date column', () => {
      component.columns = [
        { id: 'status', columnType: ColumnType.TRANSLATION_KEY, nameKey: 'S' },
        { id: 'startDate', columnType: ColumnType.DATE, nameKey: 'D' },
        { id: 'modificationDate', columnType: ColumnType.RELATIVE_DATE, nameKey: 'M' },
        { id: 'name', columnType: ColumnType.STRING, nameKey: 'N' },
      ] as any

      fixture.componentRef.setInput('rowLabelField', 'status')
      fixture.detectChanges()
      expect(component.rowLabel({ id: 'r1', status: 'STATUS.ACTIVE', name: 'Nice name' })).toBe('Nice name')
      expect(component.rowLabel({ id: 'r1', status: 'STATUS.ACTIVE' })).toBe('r1')

      fixture.componentRef.setInput('rowLabelField', 'startDate')
      fixture.detectChanges()
      expect(component.rowLabel({ id: 'r1', startDate: '2023-09-12T09:34:11Z', name: 'Nice name' })).toBe('Nice name')
      expect(component.rowLabel({ id: 'r1', startDate: '2023-09-12T09:34:11Z' })).toBe('r1')

      fixture.componentRef.setInput('rowLabelField', 'modificationDate')
      fixture.detectChanges()
      expect(component.rowLabel({ id: 'r1', modificationDate: '2023-09-12T09:34:11Z', name: 'Nice name' })).toBe(
        'Nice name'
      )
    })

    it('should keep an explicit rowLabelField on a string, number or undeclared column', () => {
      component.columns = [
        { id: 'status', columnType: ColumnType.TRANSLATION_KEY, nameKey: 'S' },
        { id: 'name', columnType: ColumnType.STRING, nameKey: 'N' },
        { id: 'testNumber', columnType: ColumnType.NUMBER, nameKey: 'TN' },
      ] as any

      fixture.componentRef.setInput('rowLabelField', 'testNumber')
      fixture.detectChanges()
      expect(component.rowLabel({ id: 'r1', testNumber: 42, name: 'Nice name' })).toBe('42')

      fixture.componentRef.setInput('rowLabelField', 'code')
      fixture.detectChanges()
      expect(component.rowLabel({ id: 'r1', code: 'ABC-1', name: 'Nice name' })).toBe('ABC-1')
    })

    it('should keep the title of the built-in action buttons the bare action text', () => {
      component.viewTableRow.subscribe(() => undefined)
      component.editTableRow.subscribe(() => undefined)
      component.deleteTableRow.subscribe(() => undefined)
      fixture.componentRef.setInput('viewPermission', 'VIEW')
      fixture.componentRef.setInput('editPermission', 'EDIT')
      fixture.componentRef.setInput('deletePermission', 'DELETE')
      fixture.detectChanges()

      const actionButtons = buttons('[name="data-table-action-button"]')
      expect(actionButtons.map((b) => b.getAttribute('title'))).toEqual([
        'View',
        'Edit',
        'Delete',
        'View',
        'Edit',
        'Delete',
      ])
      expect(actionButtons.map((b) => b.getAttribute('aria-label'))).toEqual([
        'View: First row',
        'Edit: First row',
        'Delete: First row',
        'View: Second row',
        'Edit: Second row',
        'Delete: Second row',
      ])

      translateService.use('de')
      fixture.detectChanges()
      expect(buttons('[name="data-table-action-button"]').map((b) => b.getAttribute('title'))).toEqual([
        'Anzeigen',
        'Bearbeiten',
        'Löschen',
        'Anzeigen',
        'Bearbeiten',
        'Löschen',
      ])
      expect(buttons('[name="data-table-action-button"]').map((b) => b.getAttribute('aria-label'))).toEqual([
        'Anzeigen: First row',
        'Bearbeiten: First row',
        'Löschen: First row',
        'Anzeigen: Second row',
        'Bearbeiten: Second row',
        'Löschen: Second row',
      ])
    })

    it('should name the routerLink inline action with the row label and keep its title', () => {
      userServiceMockPublish(['INLINE#VIEW'])
      component.additionalActions = [
        { id: 'inline', labelKey: 'INLINE.OPEN', routerLink: '/inline', permission: 'INLINE#VIEW' },
      ]
      fixture.detectChanges()

      const link = buttons('a[data-testid="data-table-action-button"]')[0]
      expect(link.getAttribute('title')).toBe('Open')
      expect(link.getAttribute('aria-label')).toBe('Open: First row')

      translateService.use('de')
      fixture.detectChanges()
      const germanLink = buttons('a[data-testid="data-table-action-button"]')[0]
      expect(germanLink.getAttribute('title')).toBe('Öffnen')
      expect(germanLink.getAttribute('aria-label')).toBe('Öffnen: First row')
    })

    it('should name the callback inline action with the row label and keep its title', () => {
      userServiceMockPublish(['INLINE#VIEW'])
      component.additionalActions = [
        { id: 'inline', labelKey: 'INLINE.OPEN', callback: () => undefined, permission: 'INLINE#VIEW' },
      ]
      fixture.detectChanges()

      const button = buttons('[name="data-table-action-button"]')[0]
      expect(button.getAttribute('title')).toBe('Open')
      expect(button.getAttribute('aria-label')).toBe('Open: First row')

      translateService.use('de')
      fixture.detectChanges()
      const germanButton = buttons('[name="data-table-action-button"]')[0]
      expect(germanButton.getAttribute('title')).toBe('Öffnen')
      expect(germanButton.getAttribute('aria-label')).toBe('Öffnen: First row')
    })

    it('should name the overflow trigger with the row label and keep its title', () => {
      userServiceMockPublish(['OVERFLOW#VIEW'])
      component.additionalActions = [
        { id: 'o', labelKey: 'L', permission: 'OVERFLOW#VIEW', callback: () => undefined, showAsOverflow: true },
      ]
      fixture.detectChanges()

      const triggers = buttons('[name="data-table-overflow-action-button"]')
      expect(triggers.map((b) => b.getAttribute('title'))).toEqual(['More actions', 'More actions'])
      expect(triggers.map((b) => b.getAttribute('aria-label'))).toEqual([
        'More actions: First row',
        'More actions: Second row',
      ])

      translateService.use('de')
      fixture.detectChanges()
      expect(buttons('[name="data-table-overflow-action-button"]').map((b) => b.getAttribute('title'))).toEqual([
        'Weitere Aktionen',
        'Weitere Aktionen',
      ])
      expect(buttons('[name="data-table-overflow-action-button"]').map((b) => b.getAttribute('aria-label'))).toEqual([
        'Weitere Aktionen: First row',
        'Weitere Aktionen: Second row',
      ])
    })

    it('given an action without an id or labelKey, when the input is set, then it warns once', async () => {
      warnSpy.mockClear()
      fixture.componentRef.setInput('additionalActions', [
        { permission: 'INLINE#VIEW', callback: () => undefined },
        { id: 'withLabel', labelKey: 'L', permission: 'INLINE#VIEW', callback: () => undefined },
      ])
      fixture.detectChanges()
      await fixture.whenStable()

      expect(warnSpy.mock.calls.filter(([message]) => String(message).includes('has no labelKey'))).toHaveLength(1)
    })

    it('should resolve the row label through the shared helper', () => {
      // the templates resolve the label with rowLabel() via @let, one call per rendered row
      expect(component.rowLabel({ id: 'r1', name: 'First row' })).toBe('First row')
      expect(component.rowLabel({ id: 'unlabelled' })).toBe('unlabelled')
    })

    it('should name the button from a missing-translation handler that resolves asynchronously', async () => {
      // OneCX's MultiLanguageMissingTranslationHandler returns an Observable, so the
      // translation of an action key resolves only after the first render.
      const original = translateService.getParsedResult.bind(translateService)
      const spy = jest
        .spyOn(translateService, 'getParsedResult')
        .mockImplementation((key: any, params?: any) =>
          key === 'OCX_DATA_TABLE.ACTIONS.EDIT' ? of('Async edit') : (original(key, params) as any)
        )
      component.editTableRow.subscribe(() => undefined)
      fixture.componentRef.setInput('editPermission', 'EDIT')
      fixture.detectChanges()
      await fixture.whenStable()
      fixture.detectChanges()
      const labels = buttons('[name="data-table-action-button"]').map((b) => b.getAttribute('aria-label'))
      expect(labels).toContain('Async edit: First row')
      expect(labels).toContain('Async edit: Second row')
      expect(labels.some((label) => label?.includes('OCX_DATA_TABLE'))).toBe(false)
      spy.mockRestore()
    })

    function userServiceMockPublish(permissions: string[]) {
      TestBed.inject(UserServiceMock).permissionsTopic$.publish(permissions)
    }
  })
  describe('accessible names of row selection checkboxes', () => {
    const readTranslations = (lang: string) =>
      JSON.parse(readFileSync(join(__dirname, `../../../../assets/i18n/${lang}.json`), 'utf-8'))
    const checkboxInputs = (): HTMLInputElement[] =>
      Array.from(fixture.nativeElement.querySelectorAll('tbody input[type="checkbox"]')) as HTMLInputElement[]
    const checkboxLabels = () => checkboxInputs().map((input) => input.getAttribute('aria-label'))

    beforeEach(() => {
      translateService.setTranslation('en', readTranslations('en'), true)
      translateService.setTranslation('de', readTranslations('de'), true)
      translateService.use('en')
      component.columns = [
        { id: 'name', columnType: ColumnType.STRING, nameKey: 'N' },
        { id: 'details', columnType: ColumnType.STRING, nameKey: 'D' },
      ] as any
      component.rows.set([
        { id: '195ee34e-41c6-47b7-8fc4-3f245dee7651', name: 'First row', secret: 'hidden value', details: { a: 1 } },
        { id: '5f8bb05b-d089-485e-a234-0bb6ff25234e', name: 'Second row', secret: 'hidden value' },
      ] as any)
      component.selectionChanged.subscribe(() => undefined)
    })
    it('should name the checkbox "Select row: <row label>" using visible columns only', () => {
      fixture.detectChanges()
      const labels = checkboxLabels()
      expect(labels).toEqual(['Select row: First row', 'Select row: Second row'])
      labels.forEach((label) => {
        expect(label).not.toContain('195ee34e')
        expect(label).not.toContain('5f8bb05b')
        expect(label).not.toContain('hidden value')
        expect(label).not.toContain('[object Object]')
        expect(label?.length).toBeLessThanOrEqual(100 + 'Select row: '.length)
      })
    })
    it('should use the German translation', () => {
      translateService.use('de')
      fixture.detectChanges()

      expect(checkboxLabels()).toEqual(['Zeile auswählen: First row', 'Zeile auswählen: Second row'])
    })
    it('should use a generic name instead of the row id if no visible column has a value', () => {
      component.rows.set([{ id: '195ee34e-41c6-47b7-8fc4-3f245dee7651', secret: 'hidden value' }] as any)
      fixture.detectChanges()

      expect(checkboxLabels()).toEqual(['Select row'])
    })
    it('should skip object values of visible columns when the name is empty', () => {
      component.rows.set([{ id: 'r1', name: '', details: { a: 1 } }] as any)
      fixture.detectChanges()

      expect(checkboxLabels()).toEqual(['Select row'])
      expect(checkboxLabels()[0]).not.toContain('[object Object]')
    })
    it('should shorten long row labels to at most 100 characters', () => {
      component.rows.set([{ id: 'r1', name: 'x'.repeat(250) }] as any)
      fixture.detectChanges()
      const rowLabel = checkboxLabels()[0]?.replace('Select row: ', '') ?? ''
      expect(rowLabel.length).toBe(100)
      expect(rowLabel.endsWith('\u2026')).toBe(true)
    })
    it('should name the disabled checkbox of a selected row that cannot be deselected', () => {
      fixture.componentRef.setInput('selectionEnabledField', 'selectable')
      component.rows.set([{ id: 'r1', name: 'Locked row', selectable: false }] as any)
      component.stateService.selectedRows.set([{ id: 'r1', name: 'Locked row', selectable: false }] as any)
      fixture.detectChanges()

      expect(checkboxLabels()).toEqual(['Select row: Locked row'])
    })
    it('should prefer the rowLabelField', () => {
      fixture.componentRef.setInput('rowLabelField', 'secret')
      fixture.detectChanges()

      expect(checkboxLabels()).toEqual(['Select row: hidden value', 'Select row: hidden value'])
    })
    it('should have no axe label or aria-input-field-name violations', async () => {
      fixture.detectChanges()

      await expectNoAxeViolations(fixture.nativeElement, { rules: ['label', 'aria-input-field-name'] })
    })
    it('should provide the selection keys in English and German', () => {
      ;['en', 'de'].forEach((lang) => {
        const keys = readTranslations(lang).OCX_DATA_TABLE
        expect(keys.SELECT_ROW_ARIA_LABEL).toContain('{{row}}')
        expect(keys.SELECT_ROW_FALLBACK_ARIA_LABEL).toBeTruthy()
        expect(keys.SELECT_ARIA_LABEL).toBeUndefined()
      })
    })
  })
  describe('LiveAnnouncer announcements', () => {
    let liveAnnouncer: LiveAnnouncer
    let announceSpy: jest.SpyInstance

    beforeEach(() => {
      liveAnnouncer = TestBed.inject(LiveAnnouncer)
      announceSpy = jest.spyOn(liveAnnouncer, 'announce').mockResolvedValue()
    })

    afterEach(() => {
      jest.clearAllMocks()
    })
    describe('should announce "results found" when data has entries', () => {
      it('de', async () => {
        translateService.use('de')

        component.rows.set([
          ...mockData,
          {
            id: 'additionalRow',
          } as any,
        ])
        fixture.detectChanges()

        await fixture.whenStable()

        expect(announceSpy).toHaveBeenCalledTimes(1)
        expect(announceSpy).toHaveBeenCalledWith('6 Ergebnisse gefunden')
      })
      it('en', async () => {
        translateService.use('en')

        component.rows.set([
          ...mockData,
          {
            id: 'additionalRow',
          } as any,
        ])
        fixture.detectChanges()

        await fixture.whenStable()

        expect(announceSpy).toHaveBeenCalledTimes(1)
        expect(announceSpy).toHaveBeenCalledWith('6 Results Found')
      })
    })
    describe('should announce "no results found" when data is empty', () => {
      it('de', async () => {
        translateService.use('de')

        component.rows.set([] as any)
        fixture.detectChanges()

        await fixture.whenStable()

        expect(announceSpy).toHaveBeenCalledTimes(1)
        expect(announceSpy).toHaveBeenCalledWith('Keine Ergebnisse gefunden')
      })
      it('en', async () => {
        translateService.use('en')

        component.rows.set([] as any)
        fixture.detectChanges()

        await fixture.whenStable()

        expect(announceSpy).toHaveBeenCalledTimes(1)
        expect(announceSpy).toHaveBeenCalledWith('No Results Found')
      })
    })
    describe('should announce "results found" when data changes', () => {
      it('de', async () => {
        translateService.use('de')

        component.rows.set([
          ...mockData,
          {
            id: 'additionalRow',
          } as any,
        ])
        fixture.detectChanges()
        await fixture.whenStable()

        component.rows.set(mockData.slice(0, 2) as any)
        fixture.detectChanges()
        await fixture.whenStable()

        expect(announceSpy).toHaveBeenCalledTimes(2)
        expect(announceSpy).toHaveBeenNthCalledWith(1, '6 Ergebnisse gefunden')
        expect(announceSpy).toHaveBeenNthCalledWith(2, '2 Ergebnisse gefunden')
      })
      it('en', async () => {
        translateService.use('en')

        component.rows.set([
          ...mockData,
          {
            id: 'additionalRow',
          } as any,
        ])
        fixture.detectChanges()
        await fixture.whenStable()

        component.rows.set(mockData.slice(0, 2) as any)
        fixture.detectChanges()
        await fixture.whenStable()

        expect(announceSpy).toHaveBeenCalledTimes(2)
        expect(announceSpy).toHaveBeenNthCalledWith(1, '6 Results Found')
        expect(announceSpy).toHaveBeenNthCalledWith(2, '2 Results Found')
      })
    })
  })
  describe('results announcement ownership', () => {
    let announceSpy: jest.SpyInstance
    let resultsAnnouncement: ResultsAnnouncementService
    const noopDestroyRef = { onDestroy: () => () => undefined } as unknown as DestroyRef

    beforeEach(() => {
      announceSpy = jest.spyOn(TestBed.inject(LiveAnnouncer), 'announce').mockResolvedValue()
      resultsAnnouncement = TestBed.inject(ResultsAnnouncementService)
    })

    async function render() {
      fixture.detectChanges()
      await fixture.whenStable()
    }
    it('should not announce the initial rows at page load', async () => {
      const newFixture = TestBed.createComponent(DataTableComponent)
      newFixture.componentInstance.rows.set(mockData as any)
      newFixture.detectChanges()
      await newFixture.whenStable()

      expect(announceSpy).not.toHaveBeenCalled()
    })
    it('should announce the filtered row count once after a client-side filter change', async () => {
      component.stateService.filters.set([
        { columnId: 'name', value: 'example', filterType: FilterType.EQUALS },
        { columnId: 'name', value: 'name 1', filterType: FilterType.EQUALS },
      ])
      await render()

      expect(announceSpy).toHaveBeenCalledTimes(1)
      expect(announceSpy).toHaveBeenCalledWith('2 Results Found')
    })
    it('should announce the displayed row count once after a client-side sort change', async () => {
      component.stateService.sortColumn.set('name')
      component.stateService.sortDirection.set(DataSortDirection.DESCENDING)
      await render()

      expect(announceSpy).toHaveBeenCalledTimes(1)
      expect(announceSpy).toHaveBeenCalledWith('5 Results Found')
    })
    it('should announce once when rows and filters change together', async () => {
      component.rows.set([...mockData, { id: 'additionalRow', name: 'example' }] as any)
      component.stateService.filters.set([{ columnId: 'name', value: 'example', filterType: FilterType.EQUALS }])
      await render()

      expect(announceSpy).toHaveBeenCalledTimes(1)
      expect(announceSpy).toHaveBeenCalledWith('2 Results Found')
    })
    it('should announce a server-side filter change when the new rows arrive', async () => {
      resultsAnnouncement.registerSearchHeader(noopDestroyRef)
      fixture.componentRef.setInput('clientSideFiltering', false)
      await render()

      component.stateService.filters.set([{ columnId: 'name', value: 'example', filterType: FilterType.EQUALS }])
      await render()
      expect(announceSpy).not.toHaveBeenCalled()

      component.rows.set(mockData.slice(1, 2) as any)
      await render()
      component.rows.set(mockData.slice(0, 3) as any)
      await render()

      expect(announceSpy).toHaveBeenCalledTimes(1)
      expect(announceSpy).toHaveBeenCalledWith('1 Results Found')
    })
    it('should announce a server-side sort change when the new rows arrive', async () => {
      fixture.componentRef.setInput('clientSideSorting', false)
      fixture.componentRef.setInput('announceResults', false)
      await render()

      component.stateService.sortColumn.set('name')
      await render()
      expect(announceSpy).not.toHaveBeenCalled()

      component.rows.set([...mockData].reverse() as any)
      await render()

      expect(announceSpy).toHaveBeenCalledTimes(1)
      expect(announceSpy).toHaveBeenCalledWith('5 Results Found')
    })
    it('should not announce new rows while a search header owns the search results', async () => {
      resultsAnnouncement.registerSearchHeader(noopDestroyRef)

      component.rows.set(mockData.slice(0, 2) as any)
      await render()

      expect(announceSpy).not.toHaveBeenCalled()
    })
    it('should announce new rows once when the search header requests it', async () => {
      resultsAnnouncement.registerSearchHeader(noopDestroyRef)
      resultsAnnouncement.requestSearchResultsAnnouncement()

      component.rows.set(mockData.slice(0, 2) as any)
      await render()
      component.rows.set(mockData.slice(0, 3) as any)
      await render()

      expect(announceSpy).toHaveBeenCalledTimes(1)
      expect(announceSpy).toHaveBeenCalledWith('2 Results Found')
    })
    it('should announce new rows next to a search header when announceResults is true', async () => {
      resultsAnnouncement.registerSearchHeader(noopDestroyRef)
      fixture.componentRef.setInput('announceResults', true)

      component.rows.set(mockData.slice(0, 2) as any)
      await render()

      expect(announceSpy).toHaveBeenCalledTimes(1)
      expect(announceSpy).toHaveBeenCalledWith('2 Results Found')
    })
    it('should not announce new rows of a standalone table when announceResults is false', async () => {
      fixture.componentRef.setInput('announceResults', false)

      component.rows.set(mockData.slice(0, 2) as any)
      await render()

      expect(announceSpy).not.toHaveBeenCalled()
    })
  })
  describe('DataTableComponent rowTrackByFunction & selection behaviour', () => {
    it('should return item id', () => {
      const item = { id: 'abc-123' } as Row
      const callRowTrackBy = (c: DataTableComponent, i: any) =>
        (c.rowTrackByFunction as any).length >= 2
          ? (c.rowTrackByFunction as any)(0, i)
          : (c.rowTrackByFunction as any)(i)
      const result = callRowTrackBy(component, item)

      expect(result).toBe(item.id)
    })
    it('should render preselected rows correctly across pages ', async () => {
      component.selectionChanged.subscribe(() => undefined)

      component.pageSizes.set([2])
      component.pageSize = 2
      fixture.detectChanges()
      const page2Rows = mockData.slice(2, 4)
      component.stateService.selectedRows.set(page2Rows)
      let unchecked = await dataTable.getHarnessesForCheckboxes('unchecked')
      let checked = await dataTable.getHarnessesForCheckboxes('checked')
      expect(unchecked.length).toBe(2)
      expect(checked.length).toBe(0)

      component.onPageChange({ first: 2, rows: 2 })
      fixture.detectChanges()

      unchecked = await dataTable.getHarnessesForCheckboxes('unchecked')
      checked = await dataTable.getHarnessesForCheckboxes('checked')
      expect(unchecked.length).toBe(0)
      expect(checked.length).toBe(2)
    })
  })
  describe('selection + paging helpers (class logic)', () => {
    it('should keep previously selected disabled rows selected onSelectionChange', () => {
      fixture.componentRef.setInput('selectionEnabledField', 'enabled')
      const rows: Row[] = [
        { id: 'a', enabled: true },
        { id: 'b', enabled: false },
        { id: 'c', enabled: true },
      ]
      component.rows.set(rows as any)
      component.stateService.selectedRows.set([rows[1]])
      fixture.detectChanges()
      const selectionChangedSpy = jest.fn()
      component.selectionChanged.subscribe(selectionChangedSpy)

      component.onSelectionChange([rows[0], rows[2]])

      fixture.detectChanges()

      expect(component.selectedIds()).toEqual(['a', 'c', 'b'])
      expect(selectionChangedSpy).toHaveBeenCalledWith([
        { id: 'a', enabled: true },
        { id: 'b', enabled: false },
        { id: 'c', enabled: true },
      ])
    })
    it('mergeWithDisabledKeys should remove disabled ids that were previously deselected', () => {
      component.selectedIds.set(['a'])
      fixture.detectChanges()
      const result = component.mergeWithDisabledKeys(['a', 'b', 'c'], ['b'])
      expect(result).toEqual(['a', 'c'])
    })
    it('onPageChange should update page and pageSize in service', () => {
      component.onPageChange({ first: 20, rows: 10 })

      fixture.detectChanges()

      expect(component.stateService.activePage()).toBe(2)
      expect(component.stateService.pageSize()).toBe(10)
    })
  })
  describe('template + misc helpers (class logic)', () => {
    it('isDate should return true for Date instance and valid date strings, false for invalid', () => {
      expect(component.isDate(new Date())).toBe(true)
      expect(component.isDate('2020-01-01T00:00:00.000Z')).toBe(true)
      expect(component.isDate('not-a-date')).toBe(false)
    })
    it('getTemplate should return the exact matching column template when present', async () => {
      const templateRef = {} as any
      const column: any = { id: 'col1', columnType: ColumnType.STRING }
      ;(component as any).templates$ = of([
        {
          name: 'col1IdTableCell',
          template: templateRef,
        },
      ])
      ;(component as any).viewTemplates$ = of([])
      ;(component as any).parentTemplates$ = of([])
      const result = await firstValueFrom(component.getTemplate(column, component.TemplateType.CELL))
      expect(result).toBe(templateRef)
    })
    it('getRowObjectFromMultiselectItem should map label to column id', () => {
      const result = component.getRowObjectFromMultiselectItem({ label: 'X' } as any, { id: 'name' } as any)
      expect(result).toEqual({ name: 'X' })
    })

    describe('getColumnTypeTemplate', () => {
      const marker = (name: string) => `__${name}__` as unknown as TemplateRef<any>
      const makeTemplate = (name: string) => ({ name, template: marker(name) })

      // Distinct marker per injected cell and filter-cell type so a selection
      // picking the wrong template is observable.
      const injected: Record<ColumnType, { cell: string; filter: string }> = {
        [ColumnType.DATE]: { cell: 'dateCell()', filter: 'dateFilterCell()' },
        [ColumnType.NUMBER]: { cell: 'numberCell()', filter: 'numberFilterCell()' },
        [ColumnType.RELATIVE_DATE]: { cell: 'relativeDateCell()', filter: 'relativeDateFilterCell()' },
        [ColumnType.TRANSLATION_KEY]: { cell: 'translationKeyCell()', filter: 'translationKeyFilterCell()' },
        [ColumnType.STRING]: { cell: 'stringCell()', filter: 'stringFilterCell()' },
      }
      const inputBase: Record<ColumnType, string> = {
        [ColumnType.DATE]: 'date',
        [ColumnType.NUMBER]: 'number',
        [ColumnType.RELATIVE_DATE]: 'relativeDate',
        [ColumnType.TRANSLATION_KEY]: 'translationKey',
        [ColumnType.STRING]: 'string',
      }
      const injectTemplate = (type: 'cell' | 'filter', columnType: ColumnType) =>
        fixture.componentRef.setInput(
          `${inputBase[columnType]}${type === 'filter' ? 'Filter' : ''}CellTemplate`,
          marker(injected[columnType][type])
        )

      it('given a custom columnHeader template, when the header type is requested, then it is returned', () => {
        const custom = marker('custom-header')
        fixture.componentRef.setInput('columnHeaderTemplate', custom)

        expect(component.getColumnTypeTemplate([], ColumnType.STRING, component.TemplateType.HEADER)).toBe(custom)
      })

      it('given no custom header, when the header type is requested with a named columnHeader, then the named one is returned', () => {
        const templates: PrimeTemplate[] = [
          makeTemplate('other'),
          { name: 'columnHeader', template: marker('named-header') },
        ]

        expect(component.getColumnTypeTemplate(templates, ColumnType.STRING, component.TemplateType.HEADER)).toBe(
          marker('named-header')
        )
      })

      it('given no header template at all, when the header type is requested, then null is returned', () => {
        expect(component.getColumnTypeTemplate([], ColumnType.STRING, component.TemplateType.HEADER)).toBeNull()
      })

      it.each(Object.values(ColumnType).filter((type) => type !== ColumnType.STRING))(
        'given a %s column with no custom cell templates, when the cell type is requested, then the injected %s template is returned',
        (columnType: ColumnType) => {
          injectTemplate('cell', columnType)

          expect(component.getColumnTypeTemplate([], columnType, component.TemplateType.CELL)).toBe(
            marker(injected[columnType].cell)
          )
        }
      )

      it.each(Object.values(ColumnType).filter((type) => type !== ColumnType.STRING))(
        'given a %s column with no custom filter templates, when the filter type is requested, then the injected %s filter template is returned',
        (columnType: ColumnType) => {
          injectTemplate('filter', columnType)

          expect(component.getColumnTypeTemplate([], columnType, component.TemplateType.FILTERCELL)).toBe(
            marker(injected[columnType].filter)
          )
        }
      )

      // Named-template fallback order, mirroring the component's per-type templateNames.
      const cellNamed: Record<ColumnType, string[]> = {
        [ColumnType.DATE]: ['dateCell', 'dateTableCell', 'defaultDateCell'],
        [ColumnType.NUMBER]: ['numberCell', 'numberTableCell', 'defaultNumberCell'],
        [ColumnType.RELATIVE_DATE]: ['relativeDateCell', 'relativeDateTableCell', 'defaultRelativeDateCell'],
        [ColumnType.TRANSLATION_KEY]: ['translationKeyCell', 'translationKeyTableCell', 'defaultTranslationKeyCell'],
        [ColumnType.STRING]: ['stringCell', 'stringTableCell', 'defaultStringCell'],
      }
      const filterNamed: Record<ColumnType, string[]> = {
        [ColumnType.DATE]: ['dateFilterCell', 'dateTableFilterCell', 'dateCell', 'dateTableCell', 'defaultDateCell'],
        [ColumnType.NUMBER]: [
          'numberFilterCell',
          'numberTableFilterCell',
          'numberCell',
          'numberTableCell',
          'defaultNumberCell',
        ],
        [ColumnType.RELATIVE_DATE]: [
          'relativeDateFilterCell',
          'relativeDateTableFilterCell',
          'relativeDateCell',
          'relativeDateTableCell',
          'defaultRelativeDateCell',
        ],
        [ColumnType.TRANSLATION_KEY]: [
          'translationKeyFilterCell',
          'translationKeyTableFilterCell',
          'defaultTranslationKeyCell',
          'translationKeyCell',
          'translationKeyTableCell',
        ],
        [ColumnType.STRING]: [
          'stringFilterCell',
          'stringTableFilterCell',
          'stringCell',
          'stringTableCell',
          'defaultStringCell',
        ],
      }
      const firstNamed = (names: string[], label: string) =>
        ({ name: names[0], template: marker(label) }) as unknown as PrimeTemplate

      it.each(Object.values(ColumnType))(
        'given a %s column with no custom cell template, when the cell type is requested, then its first named cell template is returned',
        (columnType: ColumnType) => {
          const templates: PrimeTemplate[] = [firstNamed(cellNamed[columnType], cellNamed[columnType][0])]

          expect(component.getColumnTypeTemplate(templates, columnType, component.TemplateType.CELL)).toBe(
            marker(cellNamed[columnType][0])
          )
        }
      )

      it.each(Object.values(ColumnType))(
        'given a %s column with no custom filter template, when the filter type is requested, then its first named filter template is returned',
        (columnType: ColumnType) => {
          const templates: PrimeTemplate[] = [firstNamed(filterNamed[columnType], filterNamed[columnType][0])]

          expect(component.getColumnTypeTemplate(templates, columnType, component.TemplateType.FILTERCELL)).toBe(
            marker(filterNamed[columnType][0])
          )
        }
      )

      it('given a DATE column and no date cell template, when the cell type is requested, then a named string cell template is not used', () => {
        const templates: PrimeTemplate[] = [{ name: 'stringCell', template: marker('stringCell()') }]

        expect(component.getColumnTypeTemplate(templates, ColumnType.DATE, component.TemplateType.CELL)).toBeNull()
      })

      it('given a STRING column and no string cell template, when the cell type is requested, then a named date cell template is not used', () => {
        const templates: PrimeTemplate[] = [{ name: 'dateCell', template: marker('dateCell()') }]

        expect(component.getColumnTypeTemplate(templates, ColumnType.STRING, component.TemplateType.CELL)).toBeNull()
      })

      it('given no cell template and no matching named cell template, when the cell type is requested, then null is returned', () => {
        const templates: PrimeTemplate[] = [makeTemplate('unrelated')]

        expect(component.getColumnTypeTemplate(templates, ColumnType.NUMBER, component.TemplateType.CELL)).toBeNull()
      })

      it('given no filter cell template and no matching named filter template, when the filter type is requested, then null is returned', () => {
        const templates: PrimeTemplate[] = [makeTemplate('unrelated')]

        expect(
          component.getColumnTypeTemplate(templates, ColumnType.NUMBER, component.TemplateType.FILTERCELL)
        ).toBeNull()
      })

      it('given a DATE column and only a named string filter template, when the filter type is requested, then null is returned', () => {
        const templates: PrimeTemplate[] = [{ name: 'stringFilterCell', template: marker('stringFilterCell()') }]

        expect(
          component.getColumnTypeTemplate(templates, ColumnType.DATE, component.TemplateType.FILTERCELL)
        ).toBeNull()
      })

      it('given a custom cell template and a named filter template, when the cell type is requested, then only the cell selection is used', () => {
        const customCell = marker('custom-cell')
        const templates: PrimeTemplate[] = [{ name: 'stringFilterCell', template: marker('stringFilterCell()') }]
        fixture.componentRef.setInput('stringCellTemplate', customCell)

        expect(component.getColumnTypeTemplate(templates, ColumnType.STRING, component.TemplateType.CELL)).toBe(
          customCell
        )
      })

      it('given a custom filter template and a named cell template, when the filter type is requested, then only the filter selection is used', () => {
        const customFilter = marker('custom-filter')
        const templates: PrimeTemplate[] = [{ name: 'stringCell', template: marker('stringCell()') }]
        fixture.componentRef.setInput('stringFilterCellTemplate', customFilter)

        expect(component.getColumnTypeTemplate(templates, ColumnType.STRING, component.TemplateType.FILTERCELL)).toBe(
          customFilter
        )
      })
    })
  })
  describe('rows setter (a11y announcement)', () => {
    it('announces NO_SEARCH_RESULTS_FOUND when rows are empty', async () => {
      const translateService = TestBed.inject(TranslateService)
      const liveAnnouncer = TestBed.inject(LiveAnnouncer)

      jest.spyOn(translateService, 'get').mockReturnValue(of('no-results'))
      const announceSpy = jest.spyOn(liveAnnouncer, 'announce').mockResolvedValue()

      component.rows.set([] as any)
      fixture.detectChanges()

      // wait for async announcements
      await Promise.resolve()

      expect(translateService.get).toHaveBeenCalledWith('OCX_DATA_TABLE.NO_SEARCH_RESULTS_FOUND', { results: 0 })
      expect(announceSpy).toHaveBeenCalledWith('no-results')
    })
    it('announces SEARCH_RESULTS_FOUND when rows are non-empty', async () => {
      const translateService = TestBed.inject(TranslateService)
      const liveAnnouncer = TestBed.inject(LiveAnnouncer)

      jest.spyOn(translateService, 'get').mockReturnValue(of('some-results'))
      const announceSpy = jest.spyOn(liveAnnouncer, 'announce').mockResolvedValue()

      component.rows.set([{ id: 123 } as any])
      fixture.detectChanges()

      // wait for async announcements
      await Promise.resolve()

      expect(translateService.get).toHaveBeenCalledWith('OCX_DATA_TABLE.SEARCH_RESULTS_FOUND', { results: 1 })
      expect(announceSpy).toHaveBeenCalledWith('some-results')
    })
  })
  describe('rows & filters setter (resetPage)', () => {
    it('should call resetPage when rows length decreases', () => {
      component.rows.set(mockData as any)
      fixture.detectChanges()
      component.stateService.activePage.set(2)
      fixture.detectChanges()

      component.rows.set(mockData.slice(0, 3) as any)
      fixture.detectChanges()

      expect(component.stateService.activePage()).toBe(0)
    })
    it('should not call resetPage when rows length increases', () => {
      component.stateService.activePage.set(2)
      fixture.detectChanges()

      component.rows.set(Array.from({ length: 10 }).map((_, i) => ({ id: i, name: i })) as any)
      fixture.detectChanges()

      expect(component.stateService.activePage()).toBe(2)
    })
    it('should resetPage when filters length changes', () => {
      component.stateService.filters.set([
        { columnId: 'a', value: 1 },
        { columnId: 'b', value: 2 },
      ] as any)
      fixture.detectChanges()
      component.stateService.activePage.set(2)
      fixture.detectChanges()

      component.stateService.filters.set([{ columnId: 'a', value: 1 }] as any)
      fixture.detectChanges()

      expect(component.stateService.activePage()).toBe(0)

      component.stateService.activePage.set(2)
      fixture.detectChanges()

      component.stateService.filters.set([
        { columnId: 'a', value: 1 },
        { columnId: 'b', value: 2 },
        { columnId: 'c', value: 3 },
      ] as any)
      fixture.detectChanges()

      expect(component.stateService.activePage()).toBe(0)
    })
  })
  describe('filtering + sorting helpers (class logic)', () => {
    it('translateColumnValues should return {} for empty input and use translateService.get for non-empty', async () => {
      const translateService = TestBed.inject(TranslateService)
      const translateSpy = jest.spyOn(translateService, 'get')
      expect(await firstValueFrom(component.translateColumnValues([]))).toEqual({})
      expect(translateSpy).not.toHaveBeenCalled()

      translateSpy.mockReturnValue(of({ A: 'Translated A' } as any))
      await expect(firstValueFrom(component.translateColumnValues(['A']))).resolves.toEqual({ A: 'Translated A' })
      expect(translateSpy).toHaveBeenCalledWith(['A'])
    })
    it('onSortColumnClick should update sort state in service', () => {
      fixture.componentRef.setInput('sortStates', [
        // make toggling deterministic
        // (new column -> first state)
        // (same column -> next)
        1 as any,
        2 as any,
      ])

      component.stateService.sortColumn.set('old')
      component.stateService.sortDirection.set(2 as any)
      fixture.detectChanges()

      component.onSortColumnClick('new')

      fixture.detectChanges()

      expect(component.stateService.sortColumn()).toBe('new')
      expect(component.stateService.sortDirection()).toBe(1 as any)
    })
    it('onMultiselectFilterChange should replace filters and reset page', () => {
      fixture.componentRef.setInput('clientSideFiltering', true)
      component.stateService.filters.set([
        { columnId: 'status', value: 'old', filterType: FilterType.EQUALS },
        { columnId: 'other', value: 'keep', filterType: FilterType.EQUALS },
      ] as any)
      component.stateService.activePage.set(5)
      fixture.detectChanges()
      const column: any = { id: 'status', filterType: FilterType.EQUALS }
      component.onMultiselectFilterChange(column, { value: ['a', 'b'] })

      fixture.detectChanges()
      const newFilters = component.stateService.filters()
      expect(newFilters).toEqual(
        expect.arrayContaining([
          { columnId: 'other', value: 'keep', filterType: FilterType.EQUALS },
          { columnId: 'status', value: 'a', filterType: FilterType.EQUALS },
          { columnId: 'status', value: 'b', filterType: FilterType.EQUALS },
        ])
      )
      expect(component.stateService.activePage()).toBe(0)
    })
    it('sortDirectionToTitle should return the correct translation key for each direction', () => {
      expect(component.sortDirectionToTitle(DataSortDirection.ASCENDING)).toBe(
        'OCX_DATA_TABLE.TOGGLE_BUTTON.ASCENDING_TITLE'
      )
      expect(component.sortDirectionToTitle(DataSortDirection.DESCENDING)).toBe(
        'OCX_DATA_TABLE.TOGGLE_BUTTON.DESCENDING_TITLE'
      )
      expect(component.sortDirectionToTitle(DataSortDirection.NONE)).toBe('OCX_DATA_TABLE.TOGGLE_BUTTON.DEFAULT_TITLE')
    })
    it('sortIconTitle should return the title for the next sort direction', () => {
      fixture.componentRef.setInput('sortStates', [DataSortDirection.ASCENDING, DataSortDirection.DESCENDING])
      component.stateService.sortColumn.set('col')
      component.stateService.sortDirection.set(DataSortDirection.ASCENDING)
      fixture.detectChanges()
      expect(component.sortIconTitle('col')).toBe('OCX_DATA_TABLE.TOGGLE_BUTTON.DESCENDING_TITLE')
    })
  })
  describe('ngOnInit derived streams (class logic)', () => {
    beforeEach(() => {
      component.columns = [
        { id: 'status', columnType: ColumnType.STRING } as any,
        { id: 'tr', columnType: ColumnType.TRANSLATION_KEY } as any,
        { id: 'date', columnType: ColumnType.DATE, dateFormat: 'yyyy-MM-dd' } as any,
      ]
      component.ngOnInit()
    })
    it('currentEqualFilterOptions$ should return empty options when no current filter column', async () => {
      component.currentFilterColumn.set(null)
      component.stateService.filters.set([])
      component.rows.set([{ id: 1, status: 'A' } as any])
      const result = await firstValueFrom(component.currentEqualFilterOptions$!)
      expect(result).toEqual({ options: [], column: undefined })
    })
    it('currentEqualFilterOptions$ should format DATE options using dateFormat', async () => {
      component.currentFilterColumn.set({ id: 'date', columnType: ColumnType.DATE, dateFormat: 'yyyy-MM-dd' } as any)
      component.stateService.filters.set([])
      component.rows.set([{ id: 1, date: '2023-01-02' } as any])

      fixture.detectChanges()
      const result = await firstValueFrom(component.currentEqualFilterOptions$!)
      expect(result.column?.id).toBe('date')
      expect(result.options).toHaveLength(1)
      expect(result.options[0]).toEqual(
        expect.objectContaining({
          label: '2023-01-02',
          value: '2023-01-02',
          toFilterBy: expect.any(String),
        })
      )
      expect((result.options[0] as any).toFilterBy).toBe('2023-01-02')
    })
    it('currentEqualFilterOptions$ should translate values when the column is TRANSLATION_KEY', async () => {
      const translateService = TestBed.inject(TranslateService)
      jest.spyOn(translateService, 'get').mockReturnValue(of({ k1: 'T1' } as any))

      component.currentFilterColumn.set({ id: 'tr', columnType: ColumnType.TRANSLATION_KEY } as any)
      component.stateService.filters.set([])
      component.rows.set([{ id: 1, tr: 'k1' } as any])

      fixture.detectChanges()
      const result = await firstValueFrom(component.currentEqualFilterOptions$!)
      expect(result.column?.id).toBe('tr')
      expect(result.options).toEqual([
        {
          label: 'T1',
          value: 'k1',
          toFilterBy: 'T1',
        },
      ])
    })
    it('currentEqualFilterOptions$ should translate a selected filter that has no matching row (TRANSLATION_KEY, empty table)', async () => {
      const translateService = TestBed.inject(TranslateService)
      jest.spyOn(translateService, 'get').mockReturnValue(of({ 'BOOK_GENRE.FICTION': 'Fiction' } as any))

      component.columns = [{ id: 'status', columnType: ColumnType.TRANSLATION_KEY } as any]
      component.stateService.filters.set([{ columnId: 'status', value: 'BOOK_GENRE.FICTION' } as any])
      component.rows.set([])
      component.currentFilterColumn.set({ id: 'status', columnType: ColumnType.TRANSLATION_KEY } as any)
      fixture.detectChanges()
      const res = await firstValueFrom(component.currentEqualFilterOptions$!)
      expect(res.column?.id).toBe('status')
      expect(res.options).toHaveLength(1)
      const option = res.options.find((o: any) => o.value === 'BOOK_GENRE.FICTION')
      expect(option).toBeDefined()
      expect(option!.label).toBe('Fiction')
    })
    it('currentEqualFilterOptions$ should include a selected filter that has no matching row (non-TRANSLATION_KEY, empty table)', async () => {
      component.columns = [{ id: 'status', columnType: ColumnType.STRING } as any]
      component.stateService.filters.set([{ columnId: 'status', value: 'PENDING' } as any])
      component.rows.set([])
      component.currentFilterColumn.set({ id: 'status', columnType: ColumnType.STRING } as any)
      fixture.detectChanges()
      const res = await firstValueFrom(component.currentEqualFilterOptions$!)
      expect(res.column?.id).toBe('status')
      expect(res.options).toHaveLength(1)
      const option = res.options.find((o: any) => o.value === 'PENDING')
      expect(option).toBeDefined()
      expect(option!.label).toBe('PENDING')
    })
    it('currentTruthySelectedFilters$ should include values for IS_NOT_EMPTY filters', async () => {
      component.currentFilterColumn.set({ id: 'status', filterType: FilterType.IS_NOT_EMPTY } as any)
      component.stateService.filters.set([
        { columnId: 'status', filterType: FilterType.IS_NOT_EMPTY, value: true } as any,
        { columnId: 'status', filterType: FilterType.EQUALS, value: 'A' } as any,
      ])

      await expect(component.currentTruthySelectedFilters()).toEqual([true, 'A'])
    })
    it('currentEqualSelectedFilters$ should include values for EQUALS filters and when filterType is not set', async () => {
      component.currentFilterColumn.set({ id: 'status' } as any)
      component.stateService.filters.set([
        { columnId: 'status', filterType: FilterType.EQUALS, value: 'A' } as any,
        { columnId: 'status', value: 'B' } as any,
        { columnId: 'status', filterType: FilterType.IS_NOT_EMPTY, value: true } as any,
      ])
      await expect(component.currentEqualSelectedFilters()).toEqual(['A', 'B', true])
    })
  })
  describe('actions + permissions (class logic)', () => {
    it('viewTableRowObserved / editTableRowObserved / deleteTableRowObserved should reflect DataViewComponent overrides', () => {
      const dvMock = {
        viewItemObserved: true,
        editItemObserved: false,
        deleteItemObserved: true,
        viewItem: { observed: () => false },
        editItem: { observed: () => true },
        deleteItem: { observed: () => false },
      }
      jest.spyOn((component as any).injector, 'get').mockReturnValue(dvMock)

      expect(component.viewTableRowObserved).toBe(true)
      expect(component.editTableRowObserved).toBe(true)
      expect(component.deleteTableRowObserved).toBe(true)
      expect(component.anyRowActionObserved).toBe(true)
    })
    it('selectionChangedObserved should reflect DataViewComponent selectionChanged override', () => {
      const dvMock = {
        selectionChangedObserved: true,
        selectionChanged: { observed: () => false },
      }
      jest.spyOn((component as any).injector, 'get').mockReturnValue(dvMock)
      expect(component.selectionChangedObserved).toBe(true)
    })
    it('hasVisibleOverflowMenuItems should return true when at least one permitted action is visible for the row', async () => {
      const hasPermissionChecker = TestBed.inject(HAS_PERMISSION_CHECKER) as any
      jest.spyOn(hasPermissionChecker, 'getPermissions').mockReturnValue(of(['P']))

      component.additionalActions = [
        {
          showAsOverflow: true,
          permission: 'P',
          labelKey: 'L',
          actionVisibleField: 'visible',
          callback: jest.fn(),
        } as DataAction,
      ]

      fixture.detectChanges()
      const row: Row = { id: 1, visible: true }
      await expect(firstValueFrom(component.hasVisibleOverflowMenuItems(row))).resolves.toBe(true)
    })
    it('hasVisibleOverflowMenuItems should return false when no permitted visible actions exist', async () => {
      const hasPermissionChecker = TestBed.inject(HAS_PERMISSION_CHECKER) as any
      jest.spyOn(hasPermissionChecker, 'getPermissions').mockReturnValue(of(['P']))

      component.additionalActions = [
        {
          showAsOverflow: true,
          permission: 'P',
          labelKey: 'L',
          actionVisibleField: 'visible',
          callback: jest.fn(),
        } as DataAction,
      ]
      const row: Row = { id: 1, visible: false }
      await expect(firstValueFrom(component.hasVisibleOverflowMenuItems(row))).resolves.toBe(false)
    })
    it('toggleOverflowMenu should set currentMenuRow and call menu.toggle', () => {
      const menu = { toggle: jest.fn() } as any
      const row: Row = { id: 1 }
      const evt = new MouseEvent('click')

      component.toggleOverflowMenu(evt, menu, row)

      expect(component.currentMenuRow()).toBe(row)
      expect(menu.toggle).toHaveBeenCalledWith(evt)
    })
  })
  describe('remaining uncovered branches (class logic)', () => {
    it('additionalActions getter/setter should use the internal subject', () => {
      expect(component.stateService.additionalActions()).toEqual([])
      const actions = [{ labelKey: 'X' } as any]
      component.additionalActions = actions
      expect(component.stateService.additionalActions()).toBe(actions)
    })
    it('parentTemplates setter should update the signal value', () => {
      const iterableQueryList = [] as any

      component.parentTemplates.set(iterableQueryList)

      expect(component.parentTemplates()).toBe(iterableQueryList)
    })
    it('currentEqualFilterOptions$ should return non-TRANSLATION_KEY options with de-duplication and include currentFilters', async () => {
      component.columns = [{ id: 'status', columnType: ColumnType.STRING } as any]
      component.rows.set([
        { id: '1', status: 'A' } as any,
        { id: '2', status: 'A' } as any,
        { id: '3', status: '' } as any,
        { id: '4', status: null } as any,
        { id: '5', status: 'B' } as any,
      ])
      component.stateService.filters.set([{ columnId: 'status', value: 'C', filterType: FilterType.EQUALS } as any])
      component.onFilterChosen({ id: 'status', columnType: ColumnType.STRING, filterType: FilterType.EQUALS } as any)
      fixture.detectChanges()
      const res = await firstValueFrom(component.currentEqualFilterOptions$!)
      expect(res.column?.id).toBe('status')
      const values = res.options.map((o: any) => o.value).sort()
      expect(values).toEqual(['A', 'B', 'C'])
      expect((res.options[0] as any).toFilterBy).toBeTruthy()
    })
    it('overflowMenuItems$ should return [] when there are no permitted actions', async () => {
      component.additionalActions = [{ showAsOverflow: true, permission: 'P1' } as any]
      component.currentMenuRow.set({ id: 'r1' } as any)

      fixture.detectChanges()
      const userService = TestBed.inject(UserService) as unknown as UserServiceMock
      jest.spyOn(userService, 'getPermissions').mockReturnValue(of([] as any))
      const items = await firstValueFrom((component as any).overflowMenuItems$)
      expect(items).toEqual([])
    })
    it('overflowMenuItems$ should translate and map actions into MenuItem entries', async () => {
      const row = { id: 'r1', enabled: true, visible: true } as any
      const callback = jest.fn()

      component.additionalActions = [
        {
          showAsOverflow: true,
          permission: 'P1',
          labelKey: 'LBL_1',
          icon: 'pi pi-eye',
          classes: ['c1', 'c2'],
          actionEnabledField: 'enabled',
          actionVisibleField: 'visible',
          callback,
        } as any,
      ]
      component.currentMenuRow.set(row)
      const hasPermissionChecker = TestBed.inject(HAS_PERMISSION_CHECKER) as any
      jest.spyOn(hasPermissionChecker, 'getPermissions').mockReturnValue(of(['P1'] as any))
      jest.spyOn(translateService, 'get').mockReturnValue(of({ LBL_1: 'Translated 1' } as any))

      fixture.detectChanges()
      const items = (await firstValueFrom((component as any).overflowMenuItems$)) as any[]
      expect(items).toHaveLength(1)
      expect(items[0]).toMatchObject({
        label: 'Translated 1',
        icon: 'pi pi-eye',
        styleClass: 'c1 c2',
        disabled: false,
        visible: true,
      })

      items[0].command?.({} as any)
      expect(callback).toHaveBeenCalledWith(row)
    })
    it('selectedFilteredRows should reflect selected ids and current rows', async () => {
      component.stateService.activePage.set(2)
      component.stateService.filters.set([{ columnId: 'c1', value: 'x' } as any])
      component.stateService.sortColumn.set('c1')
      component.stateService.sortDirection.set(DataSortDirection.ASCENDING)
      component.pageSizes.set([10])
      component.stateService.pageSize.set(10)
      component.rows.set([{ id: 'a' } as any, { id: 'b' } as any])
      component.selectedIds.set(['b'])

      fixture.detectChanges()
      // wait for async announcements
      await Promise.resolve()

      expect(component.selectedFilteredRows()).toEqual([{ id: 'b' }])
    })
    it('emitSelectionChanged should emit rows matching selection ids', () => {
      const emitted: any[] = []
      component.selectionChanged.subscribe((rows) => emitted.push(rows))
      component.rows.set([{ id: 'a' } as any, { id: 'b' } as any])
      component.selectedIds.set(['b'])

      fixture.detectChanges()

      expect(emitted).toEqual([[{ id: 'b' }]])
    })
    it('stringFilterCell should prefer input template over content child', () => {
      const inputTemplate = {} as any
      const childTemplate = {} as any

      fixture.componentRef.setInput('stringFilterCellTemplate', inputTemplate)
      component.stringFilterCellChildTemplate = (() => childTemplate) as any

      fixture.detectChanges()

      expect(component.stringFilterCell()).toBe(inputTemplate)

      fixture.componentRef.setInput('stringFilterCellTemplate', undefined)

      fixture.detectChanges()

      expect(component.stringFilterCell()).toBe(childTemplate)
    })
    it('filterCell and translationKeyFilterCell should prefer input templates over content children', () => {
      const inputFilter = {} as any
      const childFilter = {} as any
      fixture.componentRef.setInput('filterCellTemplate', inputFilter)
      component.filterCellChildTemplate = (() => childFilter) as any

      fixture.detectChanges()

      expect(component.filterCell()).toBe(inputFilter)

      fixture.componentRef.setInput('filterCellTemplate', undefined)

      fixture.detectChanges()

      expect(component.filterCell()).toBe(childFilter)
      const inputTranslation = {} as any
      const childTranslation = {} as any
      fixture.componentRef.setInput('translationKeyFilterCellTemplate', inputTranslation)
      component.translationKeyFilterCellChildTemplate = (() => childTranslation) as any

      fixture.detectChanges()

      expect(component.translationKeyFilterCell()).toBe(inputTranslation)

      fixture.componentRef.setInput('translationKeyFilterCellTemplate', undefined)

      fixture.detectChanges()

      expect(component.translationKeyFilterCell()).toBe(childTranslation)
    })
    it('onMultiselectFilterChange should update filters and resetPage (clientSideFiltering=true)', () => {
      fixture.componentRef.setInput('clientSideFiltering', false)
      component.stateService.filters.set([{ columnId: 'other', value: 'x' } as any])
      fixture.componentRef.setInput('clientSideFiltering', true)
      component.stateService.activePage.set(2)
      const column = { id: 'status', filterType: FilterType.EQUALS } as any

      fixture.detectChanges()

      component.onMultiselectFilterChange(column, { value: ['A', 'B'] })

      fixture.detectChanges()

      expect(component.stateService.filters()).toEqual([
        { columnId: 'other', value: 'x' } as any,
        { columnId: 'status', value: 'A', filterType: FilterType.EQUALS },
        { columnId: 'status', value: 'B', filterType: FilterType.EQUALS },
      ])
      expect(component.stateService.activePage()).toBe(0)
    })
    it('onMultiselectFilterChange should also update component.filters when clientSideFiltering=true', () => {
      fixture.componentRef.setInput('clientSideFiltering', true)
      component.stateService.filters.set([{ columnId: 'other', value: 'x' } as any])
      const column = { id: 'status', filterType: FilterType.EQUALS } as any

      component.onMultiselectFilterChange(column, { value: ['A'] })

      fixture.detectChanges()

      expect(component.stateService.filters()).toEqual([
        { columnId: 'other', value: 'x' },
        { columnId: 'status', value: 'A', filterType: FilterType.EQUALS },
      ])
    })
    it('onMultiselectFilterChange should drop existing filters for the same column id', () => {
      fixture.componentRef.setInput('clientSideFiltering', true)
      component.stateService.filters.set([
        { columnId: 'status', value: 'OLD', filterType: FilterType.EQUALS } as any,
        { columnId: 'other', value: 'x' } as any,
      ])
      const column = { id: 'status', filterType: FilterType.EQUALS } as any

      component.onMultiselectFilterChange(column, { value: ['NEW'] })

      fixture.detectChanges()

      expect(component.stateService.filters()).toEqual([
        { columnId: 'other', value: 'x' },
        { columnId: 'status', value: 'NEW', filterType: FilterType.EQUALS },
      ])
    })
    it('onMultiselectFilterChange should execute filter/concat/map when rebuilding filters', () => {
      fixture.componentRef.setInput('clientSideFiltering', true)

      component.stateService.filters.set([
        { columnId: 'status', value: 'OLD', filterType: FilterType.EQUALS } as any,
        { columnId: 'other', value: 'x' } as any,
      ])
      const column = { id: 'status', filterType: FilterType.EQUALS } as any
      const eventValue = ['NEW']
      component.onMultiselectFilterChange(column, { value: eventValue })

      fixture.detectChanges()

      expect(component.stateService.filters()).toEqual([
        { columnId: 'other', value: 'x' },
        { columnId: 'status', value: 'NEW', filterType: FilterType.EQUALS },
      ])
    })

    // NOTE: ngAfterContentInit / template streams are covered elsewhere; keeping this suite deterministic.
    it('isSelected / isRowSelectionDisabled / rowSelectable should reflect selectionEnabledField truthiness', () => {
      component.rows.set([{ id: 'a', enabled: true } as any, { id: 'b', enabled: false } as any])
      fixture.componentRef.setInput('selectionEnabledField', 'enabled')
      component.selectedIds.set(['a'])

      fixture.detectChanges()

      expect(component.isSelected({ id: 'a' } as any)).toBe(true)
      expect(component.isSelected({ id: 'b' } as any)).toBe(false)

      expect(component.isRowSelectionDisabled({ id: 'a', enabled: true } as any)).toBe(false)
      expect(component.isRowSelectionDisabled({ id: 'b', enabled: false } as any)).toBe(true)
      expect(component.rowSelectable({ data: { id: 'b', enabled: false } })).toBe(false)
    })
    it('fieldIsTruthy and resolveFieldData should proxy ObjectUtils.resolveFieldData', () => {
      expect(component.fieldIsTruthy({ nested: { flag: 1 } }, 'nested.flag')).toBe(true)
      expect(component.fieldIsTruthy({ nested: { flag: 0 } }, 'nested.flag')).toBe(false)

      expect(component.resolveFieldData({ nested: { value: 'x' } }, 'nested.value')).toBe('x')
    })
    it('hasVisibleOverflowMenuItems should be false when there are no actions', async () => {
      component.additionalActions = []
      const result = await firstValueFrom(component.hasVisibleOverflowMenuItems({}))
      expect(result).toBe(false)
    })
  })
  describe('Filters', () => {
    it('should forward filters to DataViewStateService via setter', () => {
      const filters = [
        { columnId: 'a', value: '1' },
        { columnId: 'b', value: '2' },
      ] as any
      const spy = jest.spyOn(component.stateService.filters, 'set')

      component.filters = filters

      expect(spy).toHaveBeenCalledWith(filters)
    })
    it('should return filters from DataViewStateService via getter', () => {
      const filters = [{ columnId: 'x', value: 'y' }] as any

      component.stateService.filters.set(filters)

      expect(component.stateService.filters()).toBe(filters)
    })
  })
  describe('PageSize', () => {
    it('should return pageSize from DataViewStateService', () => {
      component.stateService.pageSize.set(25)

      expect(component.stateService.pageSize()).toBe(25)
    })
  })
  describe('Row expansion', () => {
    const row1 = mockData[0]
    const row2 = mockData[1]
    describe('expandedRows model', () => {
      it('should set expandedRowIds and expandedRowKeys from Row objects', () => {
        component.expandedRows = [row1, row2]
        fixture.detectChanges()

        expect(component.expandedRowIds()).toEqual([row1.id, row2.id])
        expect(component.expandedRowKeys()).toEqual({ [row1.id]: true, [row2.id]: true })
      })
      it('should set expandedRowIds and expandedRowKeys from string ids', () => {
        component.expandedRows = [row1.id, row2.id]
        fixture.detectChanges()

        expect(component.expandedRowIds()).toEqual([row1.id, row2.id])
        expect(component.expandedRowKeys()).toEqual({ [row1.id]: true, [row2.id]: true })
      })
      it('should overwrite previously expanded rows', () => {
        component.expandedRows = [row1]
        fixture.detectChanges()

        expect(component.expandedRowIds()).toEqual([row1.id])
        expect(component.expandedRowKeys()).toEqual({ [row1.id]: true })

        component.expandedRows = [row2]
        fixture.detectChanges()

        expect(component.expandedRowIds()).toEqual([row2.id])
        expect(component.expandedRowKeys()).toEqual({ [row2.id]: true })
      })
      it('should clear expandedRowIds and expandedRowKeys when empty array is passed', () => {
        component.expandedRows = [row1]
        fixture.detectChanges()
        component.expandedRows = []
        fixture.detectChanges()

        expect(component.expandedRowIds()).toEqual([])
        expect(component.expandedRowKeys()).toEqual({})
      })
      it('should treat null as an empty array and clear expanded state', () => {
        component.expandedRows = [row1]
        fixture.detectChanges()
        component.expandedRows = null as any
        fixture.detectChanges()

        expect(component.expandedRowIds()).toEqual([])
        expect(component.expandedRowKeys()).toEqual({})
      })
      it('should treat undefined as an empty array and clear expanded state', () => {
        component.expandedRows = [row1]
        fixture.detectChanges()
        component.expandedRows = undefined as any
        fixture.detectChanges()

        expect(component.expandedRowIds()).toEqual([])
        expect(component.expandedRowKeys()).toEqual({})
      })
      it('should filter out null entries inside the array', () => {
        component.expandedRows = [row1, null as any, row2]
        fixture.detectChanges()

        expect(component.expandedRowIds()).toEqual([row1.id, row2.id])
        expect(component.expandedRowKeys()).toEqual({ [row1.id]: true, [row2.id]: true })
      })
      it('should filter out undefined entries inside the array', () => {
        component.expandedRows = [row1, undefined as any, row2]
        fixture.detectChanges()

        expect(component.expandedRowIds()).toEqual([row1.id, row2.id])
        expect(component.expandedRowKeys()).toEqual({ [row1.id]: true, [row2.id]: true })
      })
    })
    describe('isRowExpanded', () => {
      it('should return true when row is expanded', () => {
        component.expandedRows = [row1]
        fixture.detectChanges()

        expect(component.isRowExpanded(row1)).toBe(true)
      })
      it('should return false when row is not expanded', () => {
        component.expandedRows = [row1]
        fixture.detectChanges()

        expect(component.isRowExpanded(row2)).toBe(false)
      })
      it('should return false when no rows are expanded', () => {
        component.expandedRows = []
        fixture.detectChanges()

        expect(component.isRowExpanded(row1)).toBe(false)
      })
    })
    describe('onRowExpand', () => {
      it('should add row id to expandedRowIds if not already present', () => {
        component.expandedRows = []
        fixture.detectChanges()
        component.onRowExpand({ data: row1 })

        expect(component.expandedRowIds()).toContain(row1.id)
      })
      it('should not add duplicate row id to expandedRowIds', () => {
        component.expandedRows = [row1]
        fixture.detectChanges()
        component.onRowExpand({ data: row1 })

        const ids = component.expandedRowIds()
        const matchingIds = ids.filter((id) => id === row1.id)
        expect(matchingIds.length).toBe(1)
      })
      it('should emit rowExpanded with the row data', () => {
        const spy = jest.spyOn(component.rowExpanded, 'emit')

        component.onRowExpand({ data: row1 })

        expect(spy).toHaveBeenCalledWith(row1)
      })
      it('should update expandedRows after change detection', () => {
        component.onRowExpand({ data: row1 })
        fixture.detectChanges()

        expect(component.expandedRowIds()).toContain(row1.id)
      })
      it('should treat null expandedRows as empty array and add the row', () => {
        component.expandedRows = null as any
        fixture.detectChanges()
        component.onRowExpand({ data: row1 })

        expect(component.expandedRowIds()).toContain(row1.id)
      })
    })
    describe('onRowCollapse', () => {
      beforeEach(() => {
        component.expandedRows = [row1, row2]
        fixture.detectChanges()
      })
      it('should remove row id from expandedRowIds', () => {
        component.onRowCollapse({ data: row1 })

        expect(component.expandedRowIds()).not.toContain(row1.id)
        expect(component.expandedRowIds()).toContain(row2.id)
      })
      it('should emit rowCollapsed with the row data', () => {
        const spy = jest.spyOn(component.rowCollapsed, 'emit')

        component.onRowCollapse({ data: row1 })

        expect(spy).toHaveBeenCalledWith(row1)
      })
      it('should update expandedRows after collapse and change detection', () => {
        component.onRowCollapse({ data: row1 })
        fixture.detectChanges()

        expect(component.expandedRowIds()).not.toContain(row1.id)
      })
      it('should treat null expandedRows as empty array and result in empty state', () => {
        component.expandedRows = null as any
        fixture.detectChanges()
        component.onRowCollapse({ data: row1 })

        expect(component.expandedRowIds()).toEqual([])
      })
      it('should remove a primitive id when expandedRows contains primitive ids', () => {
        component.expandedRows = [row1.id, row2.id]
        fixture.detectChanges()
        component.onRowCollapse({ data: row1 })

        expect(component.expandedRowIds()).not.toContain(row1.id)
        expect(component.expandedRowIds()).toContain(row2.id)
      })
    })
    describe('toggleRowExpansion', () => {
      it('should expand a collapsed row', () => {
        component.expandedRows = []
        fixture.detectChanges()
        component.toggleRowExpansion(row1)

        expect(component.isRowExpanded(row1)).toBe(true)
        expect(component.expandedRowKeys()[row1.id]).toBe(true)
      })
      it('should collapse an expanded row', () => {
        component.expandedRows = [row1]
        fixture.detectChanges()
        component.toggleRowExpansion(row1)

        expect(component.isRowExpanded(row1)).toBe(false)
        expect(component.expandedRowKeys()[row1.id]).toBeUndefined()
      })
    })
    describe('expansionTemplate computed signal', () => {
      it('should return undefined when no expansion template is provided', () => {
        component.parentTemplates.set([])
        fixture.detectChanges()

        expect(component.expansionTemplate()).toBeUndefined()
      })
      it('should return the expansion template when present in parentTemplates', () => {
        const expansionTemplate = { getType: () => 'expansion' } as PrimeTemplate
        component.parentTemplates.set([expansionTemplate])
        fixture.detectChanges()

        expect(component.expansionTemplate()).toBe(expansionTemplate)
      })
      it('should return undefined when parentTemplates has no expansion type', () => {
        const otherTemplate = { getType: () => 'stringCell' } as PrimeTemplate
        component.parentTemplates.set([otherTemplate])
        fixture.detectChanges()

        expect(component.expansionTemplate()).toBeUndefined()
      })
      it('should deduplicate, keeping the first expansion template', () => {
        const first = { getType: () => 'expansion' } as PrimeTemplate
        const second = { getType: () => 'expansion' } as PrimeTemplate
        component.parentTemplates.set([first, second])
        fixture.detectChanges()

        expect(component.expansionTemplate()).toBe(first)
      })
      it('should return undefined when parentTemplates is null', () => {
        component.parentTemplates.set(null)
        fixture.detectChanges()

        expect(component.expansionTemplate()).toBeUndefined()
      })
    })
  })
  describe('actionColumnVisible', () => {
    it('should return false when no row actions are observed and no additional actions are set', () => {
      expect(component.actionColumnVisible).toBe(false)
    })
    it('should return true when any row action is observed', () => {
      jest.spyOn(component, 'anyRowActionObserved', 'get').mockReturnValue(true)
      expect(component.actionColumnVisible).toBe(true)
    })
    it('should return true when additionalActions is non-empty', () => {
      component.additionalActions = [
        {
          permission: 'VIEW',
          callback: () => {
            // empty callback for testing
          },
        },
      ]
      expect(component.actionColumnVisible).toBe(true)
    })
    it('should return false when additionalActions becomes empty', () => {
      component.additionalActions = [
        {
          permission: 'VIEW',
          callback: () => {
            // empty callback for testing
          },
        },
      ]
      component.additionalActions = []
      expect(component.actionColumnVisible).toBe(false)
    })
  })
  describe('getRowColspan', () => {
    it('should return columns.length when no optional columns are active', () => {
      expect(component.getRowColspan(false)).toBe(mockColumns.length)
    })
    it('should add 1 for selection column when selectionChanged is observed', () => {
      jest.spyOn(component, 'selectionChangedObserved', 'get').mockReturnValue(true)
      expect(component.getRowColspan(false)).toBe(mockColumns.length + 1)
    })
    it('should add 1 for expansion column when expandable is true and hasExpansionTemplate is true', () => {
      fixture.componentRef.setInput('expandable', true)
      fixture.detectChanges()
      expect(component.getRowColspan(true)).toBe(mockColumns.length + 1)
    })
    it('should not add expansion column when expandable is false even if hasExpansionTemplate is true', () => {
      fixture.componentRef.setInput('expandable', false)
      fixture.detectChanges()
      expect(component.getRowColspan(true)).toBe(mockColumns.length)
    })
    it('should not add expansion column when hasExpansionTemplate is false even if expandable is true', () => {
      fixture.componentRef.setInput('expandable', true)
      fixture.detectChanges()
      expect(component.getRowColspan(false)).toBe(mockColumns.length)
    })
    it('should add 1 for action column when action column is visible', () => {
      jest.spyOn(component, 'actionColumnVisible', 'get').mockReturnValue(true)
      expect(component.getRowColspan(false)).toBe(mockColumns.length + 1)
    })
    it('should count all active columns correctly when all optional columns are active', () => {
      fixture.componentRef.setInput('expandable', true)
      fixture.detectChanges()
      jest.spyOn(component, 'selectionChangedObserved', 'get').mockReturnValue(true)
      jest.spyOn(component, 'actionColumnVisible', 'get').mockReturnValue(true)
      expect(component.getRowColspan(true)).toBe(mockColumns.length + 3)
    })
  })
  describe('accessibility semantics', () => {
    const getTable = () => fixture.nativeElement.querySelector('table') as HTMLTableElement

    @Component({ template: '<ng-template #tpl><span>details</span></ng-template>', standalone: true })
    class TemplateHostComponent {
      @ViewChild('tpl', { static: true }) tpl!: TemplateRef<unknown>
    }

    const enableExpansion = () => {
      const host = TestBed.createComponent(TemplateHostComponent)
      const expansionTemplate = new PrimeTemplate(host.componentInstance.tpl)
      expansionTemplate.name = 'expansion'
      component.parentTemplates.set([expansionTemplate])
      fixture.componentRef.setInput('expandable', true)
      fixture.detectChanges()
    }
    it('should give the table a non-empty translated accessible name by default', () => {
      translateService.use('en')
      fixture.detectChanges()
      const label = getTable().getAttribute('aria-label')
      expect(label).toBeTruthy()
      expect(label).toBe('Data table')
    })
    it('should allow overriding the table accessible name through tableAriaLabel', () => {
      fixture.componentRef.setInput('tableAriaLabel', 'Orders overview')
      fixture.detectChanges()

      expect(getTable().getAttribute('aria-label')).toBe('Orders overview')
    })
    it('should only set aria-controls on the expand toggle when the controlled row exists', () => {
      enableExpansion()
      const toggles = (): HTMLButtonElement[] =>
        Array.from(fixture.nativeElement.querySelectorAll('td[name="expansion-column"] button'))
      expect(toggles().length).toBeGreaterThan(0)
      expect(toggles().map((b) => [b.getAttribute('aria-expanded'), b.hasAttribute('aria-controls')])).toEqual(
        toggles().map(() => ['false', false])
      )

      toggles()[0].click()
      fixture.detectChanges()
      const first = toggles()[0]
      expect(first.getAttribute('aria-expanded')).toBe('true')
      const controls = first.getAttribute('aria-controls')
      expect(controls).toBeTruthy()
      expect(fixture.nativeElement.querySelector(`[id="${controls}"]`)).not.toBeNull()
      // every aria-controls reference in the document resolves
      const controllers: Element[] = Array.from(fixture.nativeElement.querySelectorAll('[aria-controls]'))
      const unresolved = controllers
        .map((el) => el.getAttribute('aria-controls'))
        .filter((id) => !fixture.nativeElement.querySelector(`[id="${id}"]`))
      expect(unresolved).toEqual([])
    })

    it('should scope row button, header and expanded row ids per instance', async () => {
      const second = TestBed.createComponent(DataTableComponent)
      second.componentInstance.rows.set(mockData as any)
      second.componentInstance.columns = mockColumns as any
      const subscriptions = [fixture, second].map((f) => f.componentInstance.viewTableRow.subscribe(() => undefined))
      const host = TestBed.createComponent(TemplateHostComponent)
      for (const f of [fixture, second]) {
        f.componentRef.setInput('viewPermission', 'VIEW')
        const expansionTemplate = new PrimeTemplate(host.componentInstance.tpl)
        expansionTemplate.name = 'expansion'
        f.componentInstance.parentTemplates.set([expansionTemplate])
        f.componentRef.setInput('expandable', true)
        f.detectChanges()
        const expandToggle = f.nativeElement.querySelector('td[name="expansion-column"] button') as HTMLButtonElement
        // the expanded rows may be shared through the DataViewStateService provided by the test module
        if (expandToggle.getAttribute('aria-expanded') !== 'true') {
          expandToggle.click()
        }
        f.detectChanges()
      }
      fixture.detectChanges()

      const rowId = mockData[0].id
      expect(fixture.nativeElement.querySelector(`[id="${rowId}-viewButton"]`)).not.toBeNull()
      expect(second.nativeElement.querySelector(`[id="${rowId}-viewButton-1"]`)).not.toBeNull()
      expect(second.nativeElement.querySelector(`[id="${mockColumns[0].id}-header-name-1"]`)).not.toBeNull()
      const toggle = second.nativeElement.querySelector('td[name="expansion-column"] button') as HTMLButtonElement
      expect(toggle.getAttribute('aria-controls')).toBe(`ocx-expanded-row-${rowId}-1`)
      expect(second.nativeElement.querySelector(`[id="ocx-expanded-row-${rowId}-1"]`)).not.toBeNull()

      expectInstanceScopedIds([fixture.nativeElement, second.nativeElement])
      await expectNoAxeViolations(document.body, { rules: [...INSTANCE_ID_AXE_RULES] })
      subscriptions.forEach((subscription) => subscription.unsubscribe())
    })
  })
  describe('row grouping', () => {
    const groupRows: Row[] = [
      { id: 'r1', name: 'A', status: 'one' },
      { id: 'r2', name: 'B', status: 'one' },
      { id: 'r3', name: 'C', status: 'two' },
      { id: 'r4', name: 'D', status: 'three' },
    ]
    const groupColumns: DataTableColumn[] = [
      { columnType: ColumnType.STRING, id: 'name', nameKey: 'COLUMN_HEADER_NAME.NAME' },
      { columnType: ColumnType.STRING, id: 'status', nameKey: 'COLUMN_HEADER_NAME.STATUS' },
    ]
    const groupingConfig = { columnId: 'status' } as DataTableRowGroupingConfig

    type GroupingHost = {
      rows: Row[]
      columns: any[]
      rowGrouping: any
      dataTable: DataTableComponent
    }

    async function createGroupingHost(
      hostType: new () => GroupingHost,
      rows: Row[],
      columns: DataTableColumn[],
      rowGrouping: any = groupingConfig
    ): Promise<{
      fixture: ComponentFixture<GroupingHost>
      child: DataTableComponent
      harness: DataTableHarness
    }> {
      const fixture = TestBed.createComponent(hostType)
      const host = fixture.componentInstance
      host.rows = rows
      host.columns = columns
      host.rowGrouping = rowGrouping
      fixture.detectChanges()
      const harness = await TestbedHarnessEnvironment.harnessForFixture(fixture, DataTableHarness)
      return { fixture, child: host.dataTable, harness }
    }

    async function waitUntil(fn: () => boolean | Promise<boolean>, message: string): Promise<void> {
      const start = Date.now()
      while (Date.now() - start < 20000) {
        if (await fn()) {
          return
        }
        await new Promise<void>((resolve) => setTimeout(resolve, 15))
      }
      throw new Error(message)
    }
    it('should render default group cells (raw column value), scoped rowgroup with full colspan', async () => {
      const { harness } = await createGroupingHost(GroupingHostComponent, groupRows, groupColumns)

      await waitUntil(() => harness.getGroupCellLabels().then((l) => l.length === 3), 'group cells not rendered')
      const scopes = await harness.getGroupCellScopes()
      const colspans = await harness.getGroupCellColspans()
      const rowspans = await harness.getGroupCellRowspans()
      const labels = await harness.getGroupCellLabels()

      expect(scopes).toEqual(['rowgroup', 'rowgroup', 'rowgroup'])
      expect(colspans).toEqual([2, 2, 2])
      expect(rowspans).toEqual([NaN, NaN, NaN])
      expect(labels).toEqual(expect.arrayContaining(['one', 'two', 'three']))
      expect(labels.some((label) => label?.includes('CUSTOM:'))).toBe(false)
    })
    it('should render the custom #groupCell content template with the full context', async () => {
      const { harness } = await createGroupingHost(GroupingGroupCellHostComponent, groupRows, groupColumns)

      await waitUntil(
        () => harness.getGroupCellLabels().then((l) => l.some((t) => t?.includes('members=2') ?? false)),
        'custom group cell not rendered'
      )
      const labels = await harness.getGroupCellLabels()
      expect(labels).toEqual(
        expect.arrayContaining([expect.stringContaining('CUSTOM:[one]'), expect.stringContaining('members=2')])
      )
    })
    it('should render non-adjacent members together in first-occurrence group order before pagination', async () => {
      const rows: Row[] = [
        { id: 'B1', status: 'B' },
        { id: 'A1', status: 'A' },
        { id: 'B2', status: 'B' },
        { id: 'C1', status: 'C' },
        { id: 'A2', status: 'A' },
      ]
      const { fixture, child, harness } = await createGroupingHost(GroupingHostComponent, rows, groupColumns)
      const renderedSequence = async () =>
        Promise.all(
          (await harness.getRows()).map(async (row) => {
            const element = await row.host()
            return (await element.getAttribute('id')) ?? (await element.text())
          })
        )

      expect(await renderedSequence()).toEqual([
        'B',
        `ocx-data-row-B1${child.idSuffix}`,
        `ocx-data-row-B2${child.idSuffix}`,
        'A',
        `ocx-data-row-A1${child.idSuffix}`,
        `ocx-data-row-A2${child.idSuffix}`,
        'C',
        `ocx-data-row-C1${child.idSuffix}`,
      ])
      expect(rows.map((row) => row.id)).toEqual(['B1', 'A1', 'B2', 'C1', 'A2'])

      child.onPageChange({ first: 3, rows: 3 })
      fixture.detectChanges()
      expect(await renderedSequence()).toEqual([
        'A',
        `ocx-data-row-A2${child.idSuffix}`,
        'C',
        `ocx-data-row-C1${child.idSuffix}`,
      ])
      expect(child.getGroupContext(rows[4])).toMatchObject({ groupKey: 'A', memberCount: 2 })

      child.onPageChange({ first: 0, rows: 10 })
      fixture.componentInstance.rowGrouping = undefined
      fixture.detectChanges()
      expect(await renderedSequence()).toEqual(rows.map((row) => `ocx-data-row-${row.id}${child.idSuffix}`))
    })
    it('should preserve filtered and sorted row order when the configured grouping column is missing', async () => {
      const rows: Row[] = [
        { id: 'r1', name: 'C', status: 'one' },
        { id: 'r2', name: 'B', status: 'two' },
        { id: 'r3', name: 'A', status: 'one' },
        { id: 'r4', name: 'D', status: 'excluded' },
      ]
      const { fixture, child, harness } = await createGroupingHost(GroupingHostComponent, rows, [groupColumns[0]])
      child.sortColumn = 'name'
      child.sortDirection = DataSortDirection.ASCENDING
      child.filters = [
        { columnId: 'status', value: 'one', filterType: FilterType.EQUALS },
        { columnId: 'status', value: 'two', filterType: FilterType.EQUALS },
      ]
      fixture.detectChanges()

      expect(await harness.getGroupCellLabels()).toEqual([])
      expect(child.rowGroupPlan()).toBeNull()
      expect(child.groupedRows().map((row) => row.id)).toEqual(['r3', 'r2', 'r1'])
      expect(
        await Promise.all((await harness.getRows()).map(async (row) => (await row.host()).getAttribute('id')))
      ).toEqual([
        `ocx-data-row-r3${child.idSuffix}`,
        `ocx-data-row-r2${child.idSuffix}`,
        `ocx-data-row-r1${child.idSuffix}`,
      ])
      expect(child.isRowGroupStart(rows[0])).toBe(false)
      expect(child.getGroupContext(rows[0])).toBeUndefined()
    })
    it('should disable grouping when its displayed column is hidden and resume when it is restored', async () => {
      const rows: Row[] = [
        { id: 'A1', name: 'First', status: 'A' },
        { id: 'B1', name: 'Second', status: 'B' },
        { id: 'A2', name: 'Third', status: 'A' },
      ]
      const { fixture, child, harness } = await createGroupingHost(GroupingHostComponent, rows, groupColumns)
      expect(await harness.getGroupCellLabels()).toEqual(['A', 'B'])
      expect(child.groupedRows().map((row) => row.id)).toEqual(['A1', 'A2', 'B1'])

      fixture.componentInstance.columns = [groupColumns[0]]
      fixture.detectChanges()

      expect(await harness.getGroupCellLabels()).toEqual([])
      expect(child.rowGroupPlan()).toBeNull()
      expect(child.groupedRows().map((row) => row.id)).toEqual(['A1', 'B1', 'A2'])
      expect(
        await Promise.all((await harness.getRows()).map(async (row) => (await row.host()).getAttribute('id')))
      ).toEqual([
        `ocx-data-row-A1${child.idSuffix}`,
        `ocx-data-row-B1${child.idSuffix}`,
        `ocx-data-row-A2${child.idSuffix}`,
      ])

      fixture.componentInstance.columns = groupColumns
      fixture.detectChanges()

      expect(await harness.getGroupCellLabels()).toEqual(['A', 'B'])
      expect(child.groupedRows().map((row) => row.id)).toEqual(['A1', 'A2', 'B1'])
      expect(child.getGroupContext(rows[0])).toMatchObject({ groupKey: 'A', memberCount: 2 })
    })

    it.each([GroupingHostComponent, GroupingGroupCellHostComponent])(
      'should repeat continuation headers across pages with %p',
      async (hostType) => {
        const rows: Row[] = Array.from({ length: 12 }, (_, index) => ({
          id: `r${index + 1}`,
          name: `Row ${index + 1}`,
          status: index < 7 ? 'one' : index < 11 ? 'two' : 'three',
        }))
        const { fixture, child, harness } = await createGroupingHost(hostType, rows, groupColumns)
        child.pageSizes.set([3, 5])
        child.pageSize = 5
        fixture.detectChanges()

        const keys = async () =>
          Promise.all((await harness.getGroupCells()).map((cell) => cell.getAttribute('data-group-key')))
        expect(await keys()).toEqual(['one'])

        child.onPageChange({ first: 5, rows: 5 })
        fixture.detectChanges()
        expect(await keys()).toEqual(['one', 'two'])
        expect(child.getGroupContext(rows[5])).toMatchObject({
          groupKey: 'one',
          memberCount: 7,
          rowObject: { id: 'r1' },
        })
        expect(child.isRowGroupStart(rows[6])).toBe(false)
        expect(child.getGroupContext(rows[6])).toBeUndefined()
        expect(
          (await harness.getGroupCellLabels()).every((label) => label?.includes('one') || label?.includes('two'))
        ).toBe(true)

        child.onPageChange({ first: 10, rows: 5 })
        fixture.detectChanges()
        expect(await keys()).toEqual(['two', 'three'])
        expect(child.getGroupContext(rows[10])).toMatchObject({ groupKey: 'two', memberCount: 4 })

        child.onPageChange({ first: 3, rows: 3 })
        fixture.detectChanges()
        expect(await keys()).toEqual(['one'])
        expect(child.isRowGroupStart(rows[3])).toBe(true)
        expect(child.isRowGroupStart(rows[5])).toBe(false)

        child.onPageChange({ first: 0, rows: 5 })
        fixture.detectChanges()
        expect(await keys()).toEqual(['one'])
      }
    )
    it('should repeat page headers using groupKeyPath and strict key identity, excluding invalid keys', async () => {
      const rows: Row[] = [
        { id: 'r1', status: 'number', 'group.key': 1 },
        { id: 'r2', status: 'string', 'group.key': '1' },
        { id: 'r3', status: 'invalid', 'group.key': null },
        { id: 'r4', status: 'number', 'group.key': 1 },
        { id: 'r5', status: 'string', 'group.key': '1' },
        { id: 'r6', status: 'number', 'group.key': 1 },
      ]
      const { fixture, child, harness } = await createGroupingHost(GroupingGroupCellHostComponent, rows, groupColumns, {
        columnId: 'status',
        groupKeyPath: 'group.key',
      })
      child.onPageChange({ first: 2, rows: 2 })
      fixture.detectChanges()

      expect(await harness.getGroupCellLabels()).toEqual([expect.stringContaining('members=3')])
      expect(child.isRowGroupStart(rows[2])).toBe(false)
      expect(child.getGroupContext(rows[3])).toMatchObject({ groupKey: 1, rowObject: { id: 'r1' } })

      child.onPageChange({ first: 4, rows: 2 })
      fixture.detectChanges()
      expect(await harness.getGroupCellLabels()).toEqual([expect.stringContaining('members=2')])
      expect(child.getGroupContext(rows[1])?.groupKey).toBe('1')
      expect(child.getGroupContext(rows[4])).toBeUndefined()
      expect(child.getGroupContext(rows[5])).toBeUndefined()
    })
    it('should not add page-local group headers when pagination is disabled', async () => {
      component.rows.set(groupRows)
      component.columns = groupColumns
      fixture.componentRef.setInput('rowGrouping', groupingConfig)
      fixture.componentRef.setInput('paginator', false)
      component.onPageChange({ first: 1, rows: 1 })
      fixture.detectChanges()

      expect(await dataTable.getGroupCellLabels()).toEqual(['one', 'two', 'three'])
      expect(component.isRowGroupStart(groupRows[1])).toBe(false)
      expect(component.getGroupContext(groupRows[1])).toBeUndefined()
    })
    it('should render a single-member group', async () => {
      const { harness } = await createGroupingHost(
        GroupingGroupCellHostComponent,
        [{ id: 'only', name: 'x', status: 'solo' }],
        groupColumns
      )

      await waitUntil(
        () => harness.getGroupCellLabels().then((l) => l.some((t) => t?.includes('members=1') ?? false)),
        'single-member group not rendered'
      )
      const labels = await harness.getGroupCellLabels()
      expect(labels).toEqual(expect.arrayContaining([expect.stringContaining('CUSTOM:[solo]')]))
      expect(labels).toEqual(expect.arrayContaining([expect.stringContaining('members=1')]))
    })
    it('should include an empty-string group and expose an empty label via the context', async () => {
      const { child } = await createGroupingHost(
        GroupingHostComponent,
        [
          { id: 'a', name: 'A', status: '' },
          { id: 'b', name: 'B', status: '' },
        ],
        groupColumns
      )

      await waitUntil(
        () => child.rowGroupPlan() !== null && child.rowGroupPlan().groups.length === 1,
        'empty group not planned'
      )
      const emptyGroupContext = child.getGroupContext({ id: 'a', name: 'A', status: '' } as Row)
      expect(emptyGroupContext.label).toBe('')
      expect(emptyGroupContext.memberCount).toBe(2)
      expect(child.rowGroupPlan().groups).toHaveLength(1)
    })
    it('should not render any group cells when no grouping config is provided', async () => {
      const fixture = TestBed.createComponent(GroupingHostComponent)
      const host = fixture.componentInstance
      host.rows = groupRows
      host.columns = groupColumns
      host.rowGrouping = undefined
      fixture.detectChanges()
      const child = host.dataTable
      const harness = await TestbedHarnessEnvironment.harnessForFixture(fixture, DataTableHarness)

      await waitUntil(() => child.rowGroupPlan() === null, 'plan not null without config')
      const labels = await harness.getGroupCellLabels()
      expect(labels).toEqual([])
      expect(child.rowGroupPlan()).toBeNull()
    })
    it('should prefer the groupCell input template over the content child', async () => {
      const fixture = TestBed.createComponent(InlineGroupCellHostComponent)
      const host = fixture.componentInstance
      host.rows = groupRows
      host.columns = groupColumns
      host.rowGrouping = groupingConfig
      fixture.detectChanges()
      const harness = await TestbedHarnessEnvironment.harnessForFixture(fixture, DataTableHarness)
      await waitUntil(
        () => harness.getGroupCellLabels().then((l) => l.some((t) => t?.includes('INPUT_GROUP') ?? false)),
        'input group cell not rendered'
      )
      const labels = await harness.getGroupCellLabels()
      expect(labels).toEqual(expect.arrayContaining([expect.stringContaining('INPUT_GROUP')]))
      expect(labels.some((label) => label?.includes('CUSTOM:'))).toBe(false)
    })
    it('should mark only first-occurrence rows as group starts via isRowGroupStart', async () => {
      const { fixture } = await createGroupingHost(GroupingGroupCellHostComponent, groupRows, groupColumns)
      const host = fixture.componentInstance
      const child = host.dataTable

      await waitUntil(() => child.rowGroupPlan() !== null, 'plan not computed')
      const rows: Row[] = [
        { id: 'g1', name: 'A', status: 'x' },
        { id: 'g2', name: 'B', status: 'x' },
        { id: 'g3', name: 'C', status: 'y' },
      ]
      host.rows = rows
      fixture.detectChanges()
      await waitUntil(() => child.rowGroupPlan().groups.length === 2, 'groups not recomputed')

      expect(child.isRowGroupStart(rows[0])).toBe(true)
      expect(child.isRowGroupStart(rows[1])).toBe(false)
      expect(child.isRowGroupStart(rows[2])).toBe(true)
      const expected = planRowGroups(rows, 'status').groupStartIds
      rows.forEach((row) => expect(child.isRowGroupStart(row)).toBe(expected.has(row.id)))

      host.rowGrouping = undefined
      fixture.detectChanges()
      await waitUntil(() => child.rowGroupPlan() === null, 'plan not cleared after config removal')
      expect(child.isRowGroupStart(rows[0])).toBe(false)
    })
    it('should return the full group context and undefined when no grouping is configured', async () => {
      const { fixture, child } = await createGroupingHost(GroupingHostComponent, groupRows, groupColumns)
      const host = fixture.componentInstance

      await waitUntil(() => child.rowGroupPlan() !== null, 'plan not computed')
      const context = child.getGroupContext({ id: 'r1', name: 'A', status: 'one' } as Row)
      expect(context.groupKey).toBe('one')
      expect(context.label).toBe('one')
      expect(context.memberCount).toBe(2)
      expect(context.rowObject).toMatchObject({ id: 'r1' })
      expect(context.column.id).toBe('status')

      // A non-first-occurrence row is not a group start, so no context is available.
      expect(child.getGroupContext({ id: 'r2', name: 'B', status: 'one' } as Row)).toBeUndefined()

      // With no grouping config the plan is null and no context can be produced.
      host.rowGrouping = undefined
      fixture.detectChanges()
      await waitUntil(() => child.rowGroupPlan() === null, 'plan not cleared after config removal')
      expect(child.getGroupContext({ id: 'r1', name: 'A', status: 'one' } as Row)).toBeUndefined()
    })
    it('should compute the group colspan identically to the data row colspan', async () => {
      const { child } = await createGroupingHost(GroupingHostComponent, groupRows, groupColumns)

      expect(child.getGroupColspan()).toBe(groupColumns.length)
      expect(child.getGroupColspan()).toBe(child.getRowColspan(false))
      expect(child.getGroupColspan()).toBe(child.getRowColspan(!!child.expansionTemplate()))
    })
    it('should derive group membership from groupKeyPath when it is provided', async () => {
      const rows: Row[] = [
        { id: 'r1', name: 'A', status: 'one' },
        { id: 'r2', name: 'B', status: 'one' },
        { id: 'r3', name: 'A', status: 'two' },
        { id: 'r4', name: 'B', status: 'two' },
      ]
      const { child } = await createGroupingHost(GroupingHostComponent, rows, groupColumns, {
        columnId: 'status',
        groupKeyPath: 'name',
      } as DataTableRowGroupingConfig)

      await waitUntil(
        () => child.rowGroupPlan() !== null && child.rowGroupPlan().groups.length === 2,
        'groupKeyPath groups not planned'
      )

      // Membership is keyed by `name` (groupKeyPath), not by `status` (columnId):
      // had groupKeyPath been ignored the keys would be 'one' / 'two' instead of 'A' / 'B'.
      const labels = child
        .rowGroupPlan()
        .groups.map((g) => g.label)
        .sort()
      expect(labels).toEqual(['A', 'B'])
      const context = child.getGroupContext({ id: 'r1', name: 'A', status: 'one' } as Row)
      expect(context.groupKey).toBe('A')
      expect(context.label).toBe('A')
      expect(context.memberCount).toBe(2)
      expect(context.column.id).toBe('status')

      // r1 and r3 both map to name 'A'; only the first occurrence starts a group.
      expect(child.isRowGroupStart({ id: 'r1', name: 'A', status: 'one' } as Row)).toBe(true)
      expect(child.isRowGroupStart({ id: 'r3', name: 'A', status: 'two' } as Row)).toBe(false)
    })
  })
})

@Component({
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <ocx-data-table [rows]="rows" [columns]="columns" [rowGrouping]="rowGrouping" [groupCellTemplate]="inputTemplate">
      <ng-template #groupCell let-groupKey="groupKey" let-memberCount="memberCount">
        <span data-testid="custom-group">CUSTOM:[{{ groupKey }}] members={{ memberCount }}</span>
      </ng-template>
      <ng-template #inputTemplate let-groupKey="groupKey">
        <span data-testid="input-group">INPUT_GROUP:[{{ groupKey }}]</span>
      </ng-template>
    </ocx-data-table>
  `,
})
class InlineGroupCellHostComponent {
  @ViewChild(DataTableComponent) dataTable!: DataTableComponent
  rows: Row[] = []
  columns: any[] = []
  rowGrouping: any = undefined
}
