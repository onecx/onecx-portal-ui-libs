import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed'
import { ComponentFixture, DeferBlockState, TestBed } from '@angular/core/testing'
import { NoopAnimationsModule } from '@angular/platform-browser/animations'
import { ActivatedRoute, Router, RouterModule } from '@angular/router'
import { Component, ChangeDetectionStrategy, DestroyRef } from '@angular/core'
import { TranslateService } from '@ngx-translate/core'
import { UserService } from '@onecx/angular-integration-interface'
import { DataViewStateService } from '../../services/data-view-state.service'
import { resetWarnedActionIds } from '../../utils/row-action-label.utils'
import { ResultsAnnouncementService } from '../../services/results-announcement.service'
import { FilterType } from '../../model/filter.model'
import {
  provideAppStateServiceMock,
  provideUserServiceMock,
  UserServiceMock,
} from '@onecx/angular-integration-interface/mocks'
import {
  ensureIntersectionObserverMockExists,
  ensureMutationObserverMockExists,
  ensureOriginMockExists,
  provideTranslateTestingService,
  expectNoAxeViolations
} from '@onecx/angular-testing'
import { HAS_PERMISSION_CHECKER } from '@onecx/angular-utils'
import { TooltipStyle } from '@openng/optimus-ui/tooltip'
import { firstValueFrom, of } from 'rxjs'
import { DataListGridHarness } from '../../../../testing/data-list-grid.harness'
import { AngularAcceleratorOptimusModule } from '../../angular-accelerator-optimus.module'
import { AngularAcceleratorModule } from '../../angular-accelerator.module'
import { ColumnType } from '../../model/column-type.model'
import { DataListGridComponent } from './data-list-grid.component'
import { LiveAnnouncer } from '@angular/cdk/a11y'
import { DataSortDirection } from '../../model/data-sort-direction'
import { By } from '@angular/platform-browser'
import { TooltipOnOverflowDirective } from '../../directives/tooltipOnOverflow.directive'
import { OcxTooltipDirective } from '../../directives/tooltip.directive'

ensureOriginMockExists()
ensureIntersectionObserverMockExists()
ensureMutationObserverMockExists()

@Component({ standalone: false, changeDetection: ChangeDetectionStrategy.Eager, template: '' })
class TestRouteComponent {}

describe('DataListGridComponent', () => {
  let fixture: ComponentFixture<DataListGridComponent>
  let component: DataListGridComponent
  let translateService: TranslateService
  let listGrid: DataListGridHarness
  let router: Router
  let stateService: DataViewStateService

  const ENGLISH_LANGUAGE = 'en'
  const ENGLISH_TRANSLATIONS = {
    OCX_DATA_TABLE: {
      SHOWING: '{{first}} - {{last}} of {{totalRecords}}',
      SHOWING_WITH_TOTAL_ON_SERVER: '{{first}} - {{last}} of {{totalRecords}} ({{totalRecordsOnServer}})',
    },
    OCX_DATA_LIST_GRID: {
      SEARCH_RESULTS_FOUND: '{{results}} Results Found',
      NO_SEARCH_RESULTS_FOUND: 'No Results Found',
    },
  }

  const GERMAN_LANGUAGE = 'de'
  const GERMAN_TRANSLATIONS = {
    OCX_DATA_TABLE: {
      SHOWING: '{{first}} - {{last}} von {{totalRecords}}',
      SHOWING_WITH_TOTAL_ON_SERVER: '{{first}} - {{last}} von {{totalRecords}} ({{totalRecordsOnServer}})',
    },
    OCX_DATA_LIST_GRID: {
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
      declarations: [DataListGridComponent, TestRouteComponent],
      imports: [
        AngularAcceleratorOptimusModule,
        AngularAcceleratorModule,
        RouterModule.forRoot([{ path: '**', component: TestRouteComponent }]),
        NoopAnimationsModule,
      ],
      providers: [
        provideTranslateTestingService(TRANSLATIONS),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: {
                get: () => '1',
              },
            },
          },
        },
        provideUserServiceMock(),
        provideAppStateServiceMock(),
        TooltipStyle,
        {
          provide: HAS_PERMISSION_CHECKER,
          useExisting: UserService,
        },
        DataViewStateService,
      ],
    }).compileComponents()

    fixture = TestBed.createComponent(DataListGridComponent)
    component = fixture.componentInstance
    fixture.componentRef.setInput('data', mockData)
    fixture.componentRef.setInput('columns', mockColumns)
    fixture.componentRef.setInput('paginator', true)
    translateService = TestBed.inject(TranslateService)
    translateService.use('en')
    const userServiceMock = TestBed.inject(UserServiceMock)
    userServiceMock.permissionsTopic$.publish(['VIEW', 'EDIT', 'DELETE'])
    fixture.detectChanges()
    listGrid = await TestbedHarnessEnvironment.harnessForFixture(fixture, DataListGridHarness)
    router = TestBed.inject(Router)
    stateService = TestBed.inject(DataViewStateService)
  })

  it('should have no axe violations', async () => {
    await expectNoAxeViolations(fixture.nativeElement)
  })

  it('should create the data list grid component', () => {
    expect(component).toBeTruthy()
  })

  it('loads dataListGrid', async () => {
    const dataListGrid = await TestbedHarnessEnvironment.harnessForFixture(fixture, DataListGridHarness)
    expect(dataListGrid).toBeTruthy()
  })

  describe('DataViewStateService provider factory', () => {
    it('should reuse parent DataViewStateService when it exists (in main beforeEach)', () => {
      const componentService = fixture.debugElement.injector.get(DataViewStateService)
      expect(componentService).toBe(stateService)
    })

    it('should create a local DataViewStateService when parent service does not exist', async () => {
      TestBed.resetTestingModule()
      await TestBed.configureTestingModule({
        declarations: [DataListGridComponent],
        imports: [AngularAcceleratorOptimusModule, AngularAcceleratorModule, RouterModule, NoopAnimationsModule],
        providers: [
          provideTranslateTestingService(TRANSLATIONS),
          { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => '1' } } } },
          provideUserServiceMock(),
          provideAppStateServiceMock(),
          TooltipStyle,
          { provide: HAS_PERMISSION_CHECKER, useExisting: UserService },
        ],
      }).compileComponents()

      const localFixture = TestBed.createComponent(DataListGridComponent)
      const localService = localFixture.debugElement.injector.get(DataViewStateService)

      expect(TestBed.inject(DataViewStateService, null)).toBeNull()
      localFixture.componentInstance.stateService.activePage.set(2)
      localFixture.componentInstance.stateService.pageSize.set(25)

      expect(localService.activePage()).toBe(2)
      expect(localService.pageSize()).toBe(25)
    })
  })

  describe('filters effect', () => {
    it('should reset active page to 0 when filters changed and previous filters exist', async () => {
      const setActivePageSpy = jest.spyOn(stateService.activePage, 'set')

      stateService.activePage.set(3)

      fixture.componentRef.setInput('filters', [{ columnId: 'name', value: 'name 1' }])
      fixture.detectChanges()
      await fixture.whenStable()

      expect(setActivePageSpy).not.toHaveBeenCalledWith(0)

      fixture.componentRef.setInput('filters', [{ columnId: 'name', value: 'name 2' }])
      fixture.detectChanges()
      await fixture.whenStable()

      expect(setActivePageSpy).toHaveBeenCalledWith(0)
      expect(stateService.activePage()).toBe(0)
    })
  })

  describe('should display the paginator currentPageReport -', () => {
    it('de', async () => {
      translateService.use('de')
      const dataListGrid = await TestbedHarnessEnvironment.harnessForFixture(fixture, DataListGridHarness)
      const paginator = await dataListGrid.getPaginator()
      const currentPageReport = await paginator.getCurrentPageReportText()
      expect(currentPageReport).toEqual('1 - 5 von 5')
    })

    it('en', async () => {
      translateService.use('en')
      const dataListGrid = await TestbedHarnessEnvironment.harnessForFixture(fixture, DataListGridHarness)
      const paginator = await dataListGrid.getPaginator()
      const currentPageReport = await paginator.getCurrentPageReportText()
      expect(currentPageReport).toEqual('1 - 5 of 5')
    })
  })

  describe('should display the paginator currentPageReport  with totalRecordsOnServer -', () => {
    it('de', async () => {
      fixture.componentRef.setInput('totalRecordsOnServer', 10)
      translateService.use('de')
      const dataListGrid = await TestbedHarnessEnvironment.harnessForFixture(fixture, DataListGridHarness)
      const paginator = await dataListGrid.getPaginator()
      const currentPageReport = await paginator.getCurrentPageReportText()
      expect(currentPageReport).toEqual('1 - 5 von 5 (10)')
    })

    it('en', async () => {
      fixture.componentRef.setInput('totalRecordsOnServer', 10)
      translateService.use('en')
      const dataListGrid = await TestbedHarnessEnvironment.harnessForFixture(fixture, DataListGridHarness)
      const paginator = await dataListGrid.getPaginator()
      const currentPageReport = await paginator.getCurrentPageReportText()
      expect(currentPageReport).toEqual('1 - 5 of 5 (10)')
    })
  })

  it('should display the paginator rowsPerPageOptions', async () => {
    const dataListGrid = await TestbedHarnessEnvironment.harnessForFixture(fixture, DataListGridHarness)
    const paginator = await dataListGrid.getPaginator()
    const rowsPerPageOptions = await paginator.getRowsPerPageOptions()
    const rowsPerPageOptionsText = await rowsPerPageOptions.selectedSelectItemText(0)
    expect(rowsPerPageOptionsText).toEqual('10')
  })

  const setUpListActionButtonMockData = async () => {
    fixture.componentRef.setInput('columns', [
      ...mockColumns,
      {
        columnType: ColumnType.STRING,
        id: 'ready',
        nameKey: 'Ready',
      },
    ])

    fixture.componentRef.setInput('data', [
      {
        version: 0,
        creationDate: '2023-09-12T09:34:27.184086Z',
        creationUser: '',
        modificationDate: '2023-09-12T09:34:27.184086Z',
        modificationUser: '',
        id: 'cf9e7d6b-5362-46af-91f8-62f7ef5c6064',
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
    ])
    component.viewItem.subscribe(() => console.log())
    component.editItem.subscribe(() => console.log())
    component.deleteItem.subscribe(() => console.log())
    fixture.componentRef.setInput('viewPermission', 'VIEW')
    fixture.componentRef.setInput('editPermission', 'EDIT')
    fixture.componentRef.setInput('deletePermission', 'DELETE')

    fixture.detectChanges()
    await fixture.whenStable()
  }
  describe('list cell reflow (WCAG 1.4.10 / 1.4.12)', () => {
    beforeEach(async () => {
      fixture.componentRef.setInput('layout', 'list')
      fixture.detectChanges()
      await setUpListActionButtonMockData()
      // Let the harness stabilize the fixture so the deferred list items are rendered.
      await listGrid.getActionButtons('list')
    })

    it('should render the list items with action buttons', async () => {
      expect((await listGrid.getActionButtons('list')).length).toBeGreaterThan(0)
    })

    it('should not apply the mouse-only tooltip-on-overflow truncation to list cells', () => {
      expect(fixture.debugElement.queryAll(By.directive(TooltipOnOverflowDirective)).length).toBe(0)
    })

    it('should let list cell labels and values wrap instead of truncating them', () => {
      const cells: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('.ocx-data-list-grid-cell'))
      expect(cells.length).toBeGreaterThan(0)

      for (const cell of cells) {
        expect(cell.classList).toContain('wrap-anywhere')
        expect(cell.classList).toContain('max-w-full')
        const label = cell.querySelector<HTMLElement>('.ocx-data-list-grid-cell-label')
        const value = cell.querySelector<HTMLElement>('.ocx-data-list-grid-cell-value')
        expect(label).not.toBeNull()
        expect(value).not.toBeNull()
      }
    })

    it('should wrap the item title row and its action buttons on narrow viewports', () => {
      const titleRows: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('.item-name-row'))
      expect(titleRows.length).toBeGreaterThan(0)
      for (const row of titleRows) {
        expect(row.classList).toContain('flex-wrap')
        expect(row.querySelector('.item-name')?.classList).toContain('wrap-anywhere')
      }
    })
  })

  describe('grid item reflow (WCAG 1.4.10)', () => {
    it('should let grid item titles and subtitles wrap', async () => {
      fixture.componentRef.setInput('layout', 'grid')
      fixture.detectChanges()
      await fixture.whenStable()

      const gridItems: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('.data-grid-items'))
      expect(gridItems.length).toBeGreaterThan(0)
      for (const item of gridItems) {
        expect(item.classList).toContain('wrap-anywhere')
        expect(item.classList).toContain('min-w-0')
      }
    })
  })

  describe('Disable list action buttons based on field path', () => {
    it('should not disable any list action button by default', async () => {
      fixture.componentRef.setInput('layout', 'list')

      fixture.detectChanges()

      expect(component.viewItemObserved).toBe(false)
      expect(component.editItemObserved).toBe(false)
      expect(component.deleteItemObserved).toBe(false)

      await setUpListActionButtonMockData()

      expect(component.viewItemObserved).toBe(true)
      expect(component.editItemObserved).toBe(true)
      expect(component.deleteItemObserved).toBe(true)

      const listActions = await listGrid.getActionButtons('list')
      expect(listActions.length).toBe(3)
      const expectedIcons = ['pi pi-eye', 'pi pi-trash', 'pi pi-pencil']

      for (const action of listActions) {
        expect(await listGrid.actionButtonIsDisabled(action, 'list')).toBe(false)
        const icon = await action.getAttribute('icon')
        if (icon) {
          const index = expectedIcons.indexOf(icon)
          expect(index).toBeGreaterThanOrEqual(0)
          expectedIcons.splice(index, 1)
        }
      }

      expect(expectedIcons.length).toBe(0)
    })

    it('should dynamically enable/disable an action button based on the contents of a specified field', async () => {
      fixture.componentRef.setInput('layout', 'list')
      await setUpListActionButtonMockData()
      fixture.componentRef.setInput('viewActionEnabledField', 'ready')

      let listActions = await listGrid.getActionButtons('list')
      expect(listActions.length).toBe(3)

      for (const action of listActions) {
        const icon = await action.getAttribute('icon')
        const isDisabled = await listGrid.actionButtonIsDisabled(action, 'list')
        if (icon === 'pi pi-eye') {
          expect(isDisabled).toBe(true)
        } else {
          expect(isDisabled).toBe(false)
        }
      }

      const tempData = [...(component as any).stateService.data()]

      tempData[0]['ready'] = true

      fixture.componentRef.setInput('data', [...tempData])

      listActions = await listGrid.getActionButtons('list')

      for (const action of listActions) {
        expect(await listGrid.actionButtonIsDisabled(action, 'list')).toBe(false)
      }
    })
  })

  describe('Hide list action buttons based on field path', () => {
    it('should not hide any list action button by default', async () => {
      fixture.componentRef.setInput('layout', 'list')
      fixture.detectChanges()

      expect(component.viewItemObserved).toBe(false)
      expect(component.editItemObserved).toBe(false)
      expect(component.deleteItemObserved).toBe(false)

      await setUpListActionButtonMockData()

      expect(component.viewItemObserved).toBe(true)
      expect(component.editItemObserved).toBe(true)
      expect(component.deleteItemObserved).toBe(true)

      const listActions = await listGrid.getActionButtons('list')
      expect(listActions.length).toBe(3)
      const expectedIcons = ['pi pi-eye', 'pi pi-trash', 'pi pi-pencil']

      for (const action of listActions) {
        const icon = await action.getAttribute('icon')
        if (icon) {
          const index = expectedIcons.indexOf(icon)
          expect(index).toBeGreaterThanOrEqual(0)
          expectedIcons.splice(index, 1)
        }
      }

      expect(expectedIcons.length).toBe(0)
    })

    it('should dynamically hide/show an action button based on the contents of a specified field', async () => {
      fixture.componentRef.setInput('layout', 'list')
      await setUpListActionButtonMockData()
      fixture.componentRef.setInput('viewActionVisibleField', 'ready')

      let listActions = await listGrid.getActionButtons('list')
      expect(listActions.length).toBe(2)

      for (const action of listActions) {
        const icon = await action.getAttribute('icon')
        expect(icon === 'pi pi-eye').toBe(false)
      }

      const tempData = [...(component as any).stateService.data()]

      tempData[0]['ready'] = true

      fixture.componentRef.setInput('data', [...tempData])
      listActions = await listGrid.getActionButtons('list')

      expect(listActions.length).toBe(3)
    })
  })
  describe('Assign ids to list action buttons', () => {
    beforeEach(() => {
      fixture.componentRef.setInput('layout', 'list')

      fixture.componentRef.setInput('data', [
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
      ])
    })

    it('should assign id to view button', async () => {
      component.viewItem.subscribe(() => console.log())
      fixture.componentRef.setInput('viewPermission', 'VIEW')

      fixture.autoDetectChanges()
      await fixture.whenStable()

      expect(component.viewItemObserved).toBe(true)

      const tableActions = await listGrid.getActionButtons('list')
      expect(tableActions.length).toBe(1)

      expect(await tableActions[0].getAttribute('id')).toEqual('rowId-viewButton')
    })

    it('should assign id to edit button', async () => {
      component.editItem.subscribe(() => console.log())
      fixture.componentRef.setInput('editPermission', 'EDIT')

      fixture.autoDetectChanges()
      await fixture.whenStable()

      expect(component.editItemObserved).toBe(true)

      const tableActions = await listGrid.getActionButtons('list')
      expect(tableActions.length).toBe(1)

      expect(await tableActions[0].getAttribute('id')).toEqual('rowId-editButton')
    })

    it('should assign id to delete button', async () => {
      component.deleteItem.subscribe(() => console.log())
      fixture.componentRef.setInput('deletePermission', 'DELETE')

      fixture.autoDetectChanges()
      await fixture.whenStable()

      expect(component.deleteItemObserved).toBe(true)

      const tableActions = await listGrid.getActionButtons('list')
      expect(tableActions.length).toBe(1)

      expect(await tableActions[0].getAttribute('id')).toEqual('rowId-deleteButton')
    })

    it('should assign id to additional action button', async () => {
      fixture.componentRef.setInput('additionalActions', [
        {
          permission: 'VIEW',
          callback: () => {
            console.log('custom action clicked')
          },
          id: 'actionId',
        },
      ])

      fixture.autoDetectChanges()
      await fixture.whenStable()

      const tableActions = await listGrid.getActionButtons('list')
      expect(tableActions.length).toBe(1)

      expect(await tableActions[0].getAttribute('id')).toEqual('rowId-actionIdActionButton')
    })
  })

  const setUpGridActionButtonMockData = async () => {
    fixture.componentRef.setInput('columns', [
      ...mockColumns,
      {
        columnType: ColumnType.STRING,
        id: 'ready',
        nameKey: 'Ready',
      },
    ])
    fixture.componentRef.setInput('data', [
      {
        id: 'Test',
        imagePath:
          'https://images.unsplash.com/photo-1682686581427-7c80ab60e3f3?q=80&w=2070&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDF8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D',
        property1: 'Card 1',
        ready: false,
      },
    ])
    fixture.componentRef.setInput('titleLineId', 'property1')
    component.viewItem.subscribe(() => console.log())
    component.editItem.subscribe(() => console.log())
    component.deleteItem.subscribe(() => console.log())
    fixture.componentRef.setInput('viewPermission', 'VIEW')
    fixture.componentRef.setInput('editPermission', 'EDIT')
    fixture.componentRef.setInput('deletePermission', 'DELETE')

    fixture.detectChanges()
    await fixture.whenStable()
  }
  describe('Disable grid action buttons based on field path', () => {
    it('should not disable any grid action button by default', async () => {
      fixture.componentRef.setInput('layout', 'grid')
      fixture.detectChanges()

      expect(component.viewItemObserved).toBe(false)
      expect(component.editItemObserved).toBe(false)
      expect(component.deleteItemObserved).toBe(false)

      await setUpGridActionButtonMockData()

      expect(component.viewItemObserved).toBe(true)
      expect(component.editItemObserved).toBe(true)
      expect(component.deleteItemObserved).toBe(true)

      const gridMenuButton = await listGrid.getGridMenuButton()

      await gridMenuButton.click()

      const gridActions = await listGrid.getActionButtons('grid')
      expect(gridActions.length).toBe(3)

      for (const action of gridActions) {
        expect(await listGrid.actionButtonIsDisabled(action, 'grid')).toBe(false)
      }
    })

    it('should dynamically enable/disable an action button based on the contents of a specified field', async () => {
      fixture.componentRef.setInput('layout', 'grid')
      await setUpGridActionButtonMockData()
      fixture.componentRef.setInput('viewActionEnabledField', 'ready')
      const gridMenuButton = await listGrid.getGridMenuButton()

      await gridMenuButton.click()

      let gridActions = await listGrid.getActionButtons('grid')
      expect(gridActions.length).toBe(3)

      for (const action of gridActions) {
        const isDisabled = await listGrid.actionButtonIsDisabled(action, 'grid')
        const text = await action.text()
        if (gridActions.indexOf(action) === 0) {
          expect(text).toBe('OCX_DATA_LIST_GRID.MENU.VIEW')
          expect(isDisabled).toBe(true)
        } else {
          expect(text === 'OCX_DATA_LIST_GRID.MENU.VIEW').toBe(false)
          expect(isDisabled).toBe(false)
        }
      }

      const tempData = [...(component as any).stateService.data()]

      tempData[0]['ready'] = true

      fixture.componentRef.setInput('data', [...tempData])
      fixture.detectChanges()

      await gridMenuButton.click()
      await gridMenuButton.click()

      gridActions = await listGrid.getActionButtons('grid')
      expect(gridActions.length).toBe(3)

      for (const action of gridActions) {
        expect(await listGrid.actionButtonIsDisabled(action, 'grid')).toBe(false)
      }
    })
  })

  describe('Hide grid action buttons based on field path', () => {
    it('should not hide any grid action button by default', async () => {
      fixture.componentRef.setInput('layout', 'grid')
      fixture.detectChanges()

      expect(component.viewItemObserved).toBe(false)
      expect(component.editItemObserved).toBe(false)
      expect(component.deleteItemObserved).toBe(false)

      await setUpGridActionButtonMockData()

      expect(component.viewItemObserved).toBe(true)
      expect(component.editItemObserved).toBe(true)
      expect(component.deleteItemObserved).toBe(true)

      const gridMenuButton = await listGrid.getGridMenuButton()

      await gridMenuButton.click()

      const gridActions = await listGrid.getActionButtons('grid')
      expect(gridActions.length).toBe(3)
    })

    it('should dynamically hide/show an action button based on the contents of a specified field', async () => {
      fixture.componentRef.setInput('layout', 'grid')
      await setUpGridActionButtonMockData()
      const gridMenuButton = await listGrid.getGridMenuButton()

      await gridMenuButton.click()

      let gridActions = await listGrid.getActionButtons('grid')
      expect(gridActions.length).toBe(3)
      await gridMenuButton.click()

      fixture.componentRef.setInput('viewActionVisibleField', 'ready')

      await gridMenuButton.click()
      gridActions = await listGrid.getActionButtons('grid')
      expect(gridActions.length).toBe(2)

      for (const action of gridActions) {
        const text = await action.text()
        expect(text === 'OCX_DATA_LIST_GRID.MENU.VIEW').toBe(false)
      }

      const tempData = [...(component as any).stateService.data()]

      tempData[0]['ready'] = true

      fixture.componentRef.setInput('data', [...tempData])
      await gridMenuButton.click()
      await gridMenuButton.click()
      gridActions = await listGrid.getActionButtons('grid')
      expect(gridActions.length).toBe(3)
    })
  })

  describe('permissions for action buttons', () => {
    let userService: UserServiceMock

    beforeEach(() => {
      fixture.componentRef.setInput('data', [
        {
          version: 0,
          creationDate: '2023-09-12T09:34:11.997048Z',
          creationUser: 'creation user',
          modificationDate: '2023-09-12T09:34:11.997048Z',
          modificationUser: '',
          id: 'id1',
          name: 'name1',
          description: 'desc1',
          status: 'status1',
          responsible: 'responsible1',
          endDate: '2023-09-14T09:34:09Z',
          startDate: '2023-09-13T09:34:05Z',
          imagePath: '/path/to/image1',
          testNumber: '1',
        },
      ])

      component.viewItem.subscribe(() => console.log('view item'))
      component.editItem.subscribe(() => console.log('edit item'))
      component.deleteItem.subscribe(() => console.log('delete item'))

      userService = TestBed.inject(UserService) as unknown as UserServiceMock
    })

    describe('list layout', () => {
      beforeEach(() => {
        fixture.componentRef.setInput('layout', 'list')
        fixture.componentRef.setInput('viewPermission', 'LIST#VIEW')
        fixture.componentRef.setInput('editPermission', 'LIST#EDIT')
        fixture.componentRef.setInput('deletePermission', 'LIST#DELETE')
        fixture.componentRef.setInput('additionalActions', [])
        fixture.detectChanges()
      })

      it('should show view, delete and edit action buttons when user has VIEW, EDIT and DELETE permissions', async () => {
        userService.permissionsTopic$.publish(['LIST#VIEW', 'LIST#EDIT', 'LIST#DELETE'])

        fixture.detectChanges()
        await fixture.whenStable()

        let listActions = await listGrid.getActionButtons('list')
        expect(listActions.length).toBe(3)

        expect(await listActions[0].getAttribute('icon')).toEqual('pi pi-eye')
        expect(await listActions[1].getAttribute('icon')).toEqual('pi pi-pencil')
        expect(await listActions[2].getAttribute('icon')).toEqual('pi pi-trash')

        userService.permissionsTopic$.publish([])

        listActions = await listGrid.getActionButtons('list')
        expect(listActions.length).toBe(0)
      })

      it('should show custom inline actions if user has the required permission', async () => {
        userService.permissionsTopic$.publish(['CUSTOM#ACTION'])

        fixture.componentRef.setInput('additionalActions', [
          {
            permission: 'CUSTOM#ACTION',
            callback: () => {
              console.log('custom action clicked')
            },
            id: 'customAction',
            icon: 'pi pi-check',
            showAsOverflow: false,
          },
        ])

        fixture.detectChanges()
        await fixture.whenStable()

        let listActions = await listGrid.getActionButtons('list')
        expect(listActions.length).toBe(1)
        expect(await listActions[0].getAttribute('id')).toEqual('id1-customActionActionButton')
        userService.permissionsTopic$.publish([])

        listActions = await listGrid.getActionButtons('list')
        expect(listActions.length).toBe(0)
      })

      it('should show overflow menu when user has permission for at least one action', async () => {
        userService.permissionsTopic$.publish(['OVERFLOW#ACTION'])

        fixture.componentRef.setInput('additionalActions', [
          {
            permission: 'OVERFLOW#ACTION',
            callback: () => {
              console.log('overflow action clicked')
            },
            id: 'overflowAction',
            labelKey: 'OVERFLOW_ACTION_KEY',
            showAsOverflow: true,
          },
        ])

        fixture.detectChanges()
        await fixture.whenStable()

        const button = await listGrid.getListOverflowMenuButton()
        await button.click()

        const overflowMenu = await listGrid.getListOverflowMenu()
        expect(overflowMenu).toBeTruthy()
        const menuItems = await overflowMenu?.getAllMenuItems()
        expect(menuItems!.length).toBe(1)
        expect(await menuItems![0].getText()).toEqual('OVERFLOW_ACTION_KEY')

        userService.permissionsTopic$.publish([])
        const newMenuItems = await overflowMenu?.getAllMenuItems()
        expect(newMenuItems!.length).toBe(0)
      })
      it('should display action buttons based on multiple permissions', async () => {
        fixture.componentRef.setInput('additionalActions', [
          {
            permission: ['CUSTOM#ACTION1', 'CUSTOM#ACTION2'],
            callback: () => {
              console.log('custom action clicked')
            },
            id: 'customAction',
            icon: 'pi pi-check',
            showAsOverflow: false,
          },
          {
            permission: ['OVERFLOW#ACTION1', 'OVERFLOW#ACTION2'],
            callback: () => {
              console.log('overflow action clicked')
            },
            id: 'overflowAction',
            labelKey: 'OVERFLOW_ACTION_KEY',
            showAsOverflow: true,
          },
        ])

        fixture.componentRef.setInput('viewPermission', ['LIST#VIEW1', 'LIST#VIEW2'])
        fixture.componentRef.setInput('editPermission', ['LIST#EDIT1', 'LIST#EDIT2'])
        fixture.componentRef.setInput('deletePermission', ['LIST#DELETE1', 'LIST#DELETE2'])

        userService.permissionsTopic$.publish([
          'LIST#VIEW1',
          'LIST#VIEW2',
          'LIST#EDIT1',
          'LIST#EDIT2',
          'LIST#DELETE1',
          'LIST#DELETE2',
          'CUSTOM#ACTION1',
          'CUSTOM#ACTION2',
          'OVERFLOW#ACTION1',
          'OVERFLOW#ACTION2',
        ])

        fixture.detectChanges()
        await fixture.whenStable()

        const listActions = await listGrid.getActionButtons('list')
        expect(listActions.length).toBe(4)
        expect(await listActions[0].getAttribute('icon')).toEqual('pi pi-eye')
        expect(await listActions[1].getAttribute('icon')).toEqual('pi pi-pencil')
        expect(await listActions[2].getAttribute('icon')).toEqual('pi pi-trash')
        expect(await listActions[3].getAttribute('id')).toEqual('id1-customActionActionButton')

        const button = await listGrid.getListOverflowMenuButton()
        await button.click()

        const overflowMenu = await listGrid.getListOverflowMenu()
        expect(overflowMenu).toBeTruthy()
        const menuItems = await overflowMenu?.getAllMenuItems()
        expect(menuItems!.length).toBe(1)
        expect(await menuItems![0].getText()).toEqual('OVERFLOW_ACTION_KEY')
      })

      describe('action buttons with routerLink', () => {
        it('should render inline action button with routerLink', async () => {
          userService.permissionsTopic$.publish(['CUSTOM#ACTION'])
          jest.spyOn(console, 'log')

          fixture.componentRef.setInput('additionalActions', [
            {
              id: 'routerLinkAction',
              routerLink: '/inline',
              permission: 'CUSTOM#ACTION',
            },
          ])

          fixture.detectChanges()
          await fixture.whenStable()

          const tableActions = await listGrid.getActionButtons('list')
          expect(tableActions.length).toBe(1)

          await tableActions[0].click()
          await fixture.whenStable()
          expect(router.url).toBe('/inline')
          expect(console.log).not.toHaveBeenCalledWith('My routing Action')
        })

        it('should render overflow action button with routerLink', async () => {
          userService.permissionsTopic$.publish(['CUSTOM#ACTION'])
          jest.spyOn(console, 'log')

          fixture.componentRef.setInput('additionalActions', [
            {
              id: 'routerLinkAction',
              routerLink: '/overflow',
              permission: 'CUSTOM#ACTION',
              showAsOverflow: true,
            },
          ])

          fixture.detectChanges()
          await fixture.whenStable()

          const overflowButton = await listGrid.getListOverflowMenuButton()
          await overflowButton.click()

          const overflowMenu = await listGrid.getListOverflowMenu()
          expect(overflowMenu).toBeTruthy()
          const tableActions = await overflowMenu?.getAllMenuItems()
          expect(tableActions!.length).toBe(1)

          await tableActions![0].selectItem()
          expect(router.url).toBe('/overflow')
          expect(console.log).not.toHaveBeenCalledWith('My overflow routing Action')
        })

        describe('routerLink format and priority', () => {
          it('should handle routerLink as function returning string', async () => {
            userService.permissionsTopic$.publish(['CUSTOM#ACTION'])
            const spy = jest.spyOn(router, 'navigate').mockResolvedValue(true)
            const routerLinkFunction = jest.fn(() => '/function-link')

            fixture.componentRef.setInput('additionalActions', [
              {
                id: 'functionRouterLink',
                routerLink: routerLinkFunction,
                permission: 'CUSTOM#ACTION',
              },
            ])

            fixture.detectChanges()
            await fixture.whenStable()

            const tableActions = await listGrid.getActionButtons('list')
            await tableActions[0].click()

            expect(routerLinkFunction).toHaveBeenCalledTimes(1)
            expect(spy).toHaveBeenCalledWith(['/function-link'])
          })

          it('should handle routerLink as function returning Promise<string>', async () => {
            userService.permissionsTopic$.publish(['CUSTOM#ACTION'])
            const spy = jest.spyOn(router, 'navigate').mockResolvedValue(true)
            const routerLinkPromiseFunction = jest.fn(() => Promise.resolve('/promise-function-link'))

            fixture.componentRef.setInput('additionalActions', [
              {
                id: 'promiseFunctionRouterLink',
                routerLink: routerLinkPromiseFunction,
                permission: 'CUSTOM#ACTION',
              },
            ])

            fixture.detectChanges()
            await fixture.whenStable()

            const tableActions = await listGrid.getActionButtons('list')
            await tableActions[0].click()

            expect(routerLinkPromiseFunction).toHaveBeenCalledTimes(1)
            expect(spy).toHaveBeenCalledWith(['/promise-function-link'])
          })

          it('should handle routerLink as Promise<string>', async () => {
            userService.permissionsTopic$.publish(['CUSTOM#ACTION'])
            const spy = jest.spyOn(router, 'navigate').mockResolvedValue(true)

            fixture.componentRef.setInput('additionalActions', [
              {
                id: 'promiseRouterLink',
                routerLink: Promise.resolve('/promise-link'),
                permission: 'CUSTOM#ACTION',
              },
            ])

            fixture.detectChanges()
            await fixture.whenStable()

            const tableActions = await listGrid.getActionButtons('list')
            await tableActions[0].click()

            expect(spy).toHaveBeenCalledWith(['/promise-link'])
          })

          it('should prioritize routerLink over actionCallback when both are provided', async () => {
            userService.permissionsTopic$.publish(['CUSTOM#ACTION'])
            const callbackSpy = jest.fn()

            fixture.componentRef.setInput('additionalActions', [
              {
                id: 'routerLinkWithCallback',
                callback: callbackSpy,
                routerLink: '/prioritized-link',
                permission: 'CUSTOM#ACTION',
              },
            ])

            fixture.detectChanges()
            await fixture.whenStable()

            const tableActions = await listGrid.getActionButtons('list')
            await tableActions[0].click()

            await fixture.whenStable()
            expect(router.url).toBe('/prioritized-link')
            expect(callbackSpy).not.toHaveBeenCalled()
          })

          it('should prioritize routerLink over actionCallback in overflow menu when both are provided', async () => {
            userService.permissionsTopic$.publish(['CUSTOM#ACTION'])
            const callbackSpy = jest.fn()

            fixture.componentRef.setInput('additionalActions', [
              {
                id: 'overflowRouterLinkWithCallback',
                callback: callbackSpy,
                routerLink: '/overflow-prioritized',
                permission: 'CUSTOM#ACTION',
                showAsOverflow: true,
              },
            ])

            fixture.detectChanges()
            await fixture.whenStable()

            const overflowButton = await listGrid.getListOverflowMenuButton()
            await overflowButton.click()

            const overflowMenu = await listGrid.getListOverflowMenu()
            expect(overflowMenu).toBeTruthy()
            const tableActions = await overflowMenu?.getAllMenuItems()
            expect(tableActions!.length).toBe(1)

            await tableActions![0].selectItem()
            expect(router.url).toBe('/overflow-prioritized')
            expect(callbackSpy).not.toHaveBeenCalled()
          })
        })

        it('should execute actionCallback when no routerLink is provided', async () => {
          userService.permissionsTopic$.publish(['CUSTOM#ACTION'])
          const spy = jest.spyOn(router, 'navigate').mockResolvedValue(true)
          const callbackSpy = jest.fn()

          fixture.componentRef.setInput('additionalActions', [
            {
              id: 'callbackOnlyAction',
              callback: callbackSpy,
              permission: 'CUSTOM#ACTION',
            },
          ])

          fixture.detectChanges()
          await fixture.whenStable()

          const tableActions = await listGrid.getActionButtons('list')
          await tableActions[0].click()

          expect(spy).not.toHaveBeenCalled()
          expect(callbackSpy).toHaveBeenCalledTimes(1)
        })
      })
    })

    describe('grid layout', () => {
      beforeEach(() => {
        fixture.componentRef.setInput('layout', 'grid')
        fixture.componentRef.setInput('viewPermission', 'GRID#VIEW')
        fixture.componentRef.setInput('viewMenuItemKey', 'GRID_VIEW_KEY')
        fixture.componentRef.setInput('editPermission', 'GRID#EDIT')
        fixture.componentRef.setInput('editMenuItemKey', 'GRID_EDIT_KEY')
        fixture.componentRef.setInput('deletePermission', 'GRID#DELETE')
        fixture.componentRef.setInput('deleteMenuItemKey', 'GRID_DELETE_KEY')
        fixture.componentRef.setInput('additionalActions', [])

        fixture.detectChanges()
      })
      it('should show view, delete and edit action buttons when user has VIEW, DELETE and EDIT permissions', async () => {
        userService.permissionsTopic$.publish(['GRID#VIEW', 'GRID#EDIT', 'GRID#DELETE'])

        const gridMenuButton = await listGrid.getGridMenuButton()
        await gridMenuButton.click()

        let gridActions = await listGrid.getActionButtons('grid')
        expect(gridActions.length).toBe(3)

        expect(await gridActions[0].text()).toEqual('GRID_VIEW_KEY')
        expect(await gridActions[1].text()).toEqual('GRID_EDIT_KEY')
        expect(await gridActions[2].text()).toEqual('GRID_DELETE_KEY')

        userService.permissionsTopic$.publish([])

        await gridMenuButton.click()
        gridActions = await listGrid.getActionButtons('grid')
        expect(gridActions.length).toBe(0)
      })

      it('should show custom additional action buttons when user has the required permission', async () => {
        userService.permissionsTopic$.publish(['CUSTOM#ACTION'])

        fixture.componentRef.setInput('additionalActions', [
          {
            permission: 'CUSTOM#ACTION',
            callback: () => {
              console.log('custom action clicked')
            },
            id: 'customAction',
            labelKey: 'CUSTOM_ACTION_KEY',
          },
        ])

        const gridMenuButton = await listGrid.getGridMenuButton()
        await gridMenuButton.click()

        let gridActions = await listGrid.getActionButtons('grid')
        expect(gridActions.length).toBe(1)
        expect(await gridActions[0].text()).toEqual('CUSTOM_ACTION_KEY')

        userService.permissionsTopic$.publish([])

        await gridMenuButton.click()
        gridActions = await listGrid.getActionButtons('grid')
        expect(gridActions.length).toBe(0)
      })

      it('should display action buttons based on multiple permissions', async () => {
        fixture.componentRef.setInput('additionalActions', [
          {
            permission: ['CUSTOM#ACTION1', 'CUSTOM#ACTION2'],
            callback: () => {
              console.log('custom action clicked')
            },
            id: 'customAction',
            labelKey: 'CUSTOM_ACTION_KEY',
          },
        ])

        fixture.componentRef.setInput('viewPermission', ['GRID#VIEW1', 'GRID#VIEW2'])
        fixture.componentRef.setInput('editPermission', ['GRID#EDIT1', 'GRID#EDIT2'])
        fixture.componentRef.setInput('deletePermission', ['GRID#DELETE1', 'GRID#DELETE2'])

        userService.permissionsTopic$.publish([
          'GRID#VIEW1',
          'GRID#VIEW2',
          'GRID#EDIT1',
          'GRID#EDIT2',
          'GRID#DELETE1',
          'GRID#DELETE2',
          'CUSTOM#ACTION1',
          'CUSTOM#ACTION2',
        ])

        const gridMenuButton = await listGrid.getGridMenuButton()
        await gridMenuButton.click()

        const gridActions = await listGrid.getActionButtons('grid')
        expect(gridActions.length).toBe(4)
        expect(await gridActions[0].text()).toEqual('GRID_VIEW_KEY')
        expect(await gridActions[1].text()).toEqual('GRID_EDIT_KEY')
        expect(await gridActions[2].text()).toEqual('GRID_DELETE_KEY')
        expect(await gridActions[3].text()).toEqual('CUSTOM_ACTION_KEY')
      })

      it('should provide routerLink on grid menu item when action has string routerLink', async () => {
        userService.permissionsTopic$.publish(['CUSTOM#ACTION'])

        fixture.componentRef.setInput('additionalActions', [
          {
            permission: 'CUSTOM#ACTION',
            routerLink: '/test-route',
            id: 'customAction',
            labelKey: 'CUSTOM_ACTION_KEY',
          },
        ])

        component.setSelectedItem(mockData[0])
        fixture.detectChanges()
        await fixture.whenStable()

        const menuItems = await firstValueFrom(component.gridMenuItems$)

        const customMenuItem = menuItems.find((item) => item.label === 'CUSTOM_ACTION_KEY')
        expect(customMenuItem).toBeTruthy()
        expect(customMenuItem?.routerLink).toBe('/test-route')
        expect(customMenuItem?.command).toBeUndefined()
      })
    })
  })

  describe('accessible names of item-level buttons', () => {
    let warnSpy: jest.SpyInstance
    const buttons = (selector: string): HTMLElement[] =>
      Array.from(fixture.nativeElement.querySelectorAll(selector)) as HTMLElement[]

    beforeEach(() => {
      resetWarnedActionIds()
      warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => undefined)
      translateService.setTranslation(
        'en',
        {
          OCX_DATA_LIST_GRID: {
            ROW_ACTION_ARIA_LABEL: '{{action}}: {{row}}',
            MORE_ACTIONS_ARIA_LABEL: 'More actions',
            MENU: { VIEW: 'View', EDIT: 'Edit', DELETE: 'Delete', DEFAULT: 'Action' },
          },
        },
        true
      )
      translateService.setTranslation(
        'de',
        {
          OCX_DATA_LIST_GRID: {
            ROW_ACTION_ARIA_LABEL: '{{action}}: {{row}}',
            MORE_ACTIONS_ARIA_LABEL: 'Weitere Aktionen',
            MENU: { VIEW: 'Anzeigen', EDIT: 'Bearbeiten', DELETE: 'Löschen', DEFAULT: 'Aktion' },
          },
        },
        true
      )
      translateService.use('en')
      TestBed.inject(UserServiceMock).permissionsTopic$.publish(['EDIT', 'OVERFLOW#VIEW', 'INLINE#VIEW'])
      fixture.componentRef.setInput('layout', 'list')
      fixture.componentRef.setInput('data', [
        { id: 'r1', name: 'First item' },
        { id: 'r2', name: 'Second item' },
      ])
      fixture.componentRef.setInput('titleLineId', 'name')
    })

    afterEach(() => {
      warnSpy.mockRestore()
      resetWarnedActionIds()
    })

    async function render() {
      fixture.autoDetectChanges()
      await fixture.whenStable()
    }

    const ocxTooltipTextFor = (button: HTMLElement): string | undefined => {
      const debugElement = fixture.debugElement
        .queryAll(By.directive(OcxTooltipDirective))
        .find((de) => de.nativeElement === button)
      const directive = debugElement?.injector.get(OcxTooltipDirective)
      expect(directive).toBeTruthy()
      return (directive as unknown as OcxTooltipDirective).ocxTooltip()
    }

    it('should name built-in action buttons with the item label and keep them unique', async () => {
      component.editItem.subscribe(() => undefined)
      fixture.componentRef.setInput('editPermission', 'EDIT')
      await render()

      const labels = buttons('[name="data-list-action-button"]').map((b) => b.getAttribute('aria-label'))
      expect(labels).toEqual(['Edit: First item', 'Edit: Second item'])
    })

    it('should use German action names without English text', async () => {
      component.editItem.subscribe(() => undefined)
      fixture.componentRef.setInput('editPermission', 'EDIT')
      translateService.use('de')
      await render()

      const labels = buttons('[name="data-list-action-button"]').map((b) => b.getAttribute('aria-label'))
      expect(labels).toEqual(['Bearbeiten: First item', 'Bearbeiten: Second item'])
    })

    it('should prefer rowLabelField over the title line and fall back to the id', () => {
      fixture.componentRef.setInput('rowLabelField', 'responsible')
      fixture.detectChanges()
      expect(component.rowLabel({ id: 'x', name: 'N', responsible: 'R' })).toBe('R')
      fixture.componentRef.setInput('rowLabelField', 'unknownField')
      fixture.detectChanges()
      expect(component.rowLabel({ id: 'x', name: 'N', unknownField: 'U' })).toBe('U')
      fixture.componentRef.setInput('rowLabelField', undefined)
      fixture.detectChanges()
      expect(component.rowLabel({ id: 'x', name: 'N' })).toBe('N')
      expect(component.rowLabel({ id: 'only-id' })).toBe('only-id')
    })

    it.each([ColumnType.TRANSLATION_KEY, ColumnType.DATE, ColumnType.RELATIVE_DATE])(
      'should skip rowLabelField pointing at a %s column and fall back to the title line',
      (columnType) => {
        fixture.componentRef.setInput('columns', [
          { id: 'name', columnType: ColumnType.STRING, nameKey: 'N' },
          { id: 'status', columnType, nameKey: 'S' },
        ])
        fixture.componentRef.setInput('rowLabelField', 'status')
        fixture.detectChanges()

        expect(component.rowLabel({ id: 'x', name: 'N', status: 'STATUS.ACTIVE' })).toBe('N')
      }
    )

    it('should not use a title line pointing at a translation key column as label', () => {
      fixture.componentRef.setInput('columns', [{ id: 'name', columnType: ColumnType.TRANSLATION_KEY, nameKey: 'N' }])
      fixture.detectChanges()
      expect(component.rowLabel({ id: 'x', name: 'STATUS.ACTIVE' })).toBe('x')
    })

    it('should never render an empty aria-label for actions without labelKey and warn', async () => {
      fixture.componentRef.setInput('additionalActions', [
        { id: 'inline', permission: 'INLINE#VIEW', callback: () => undefined },
        { id: 'overflow', permission: 'OVERFLOW#VIEW', callback: () => undefined, showAsOverflow: true },
      ])
      await render()

      const inline = buttons('[name="data-list-action-button"]')
      expect(inline.map((b) => b.getAttribute('aria-label'))).toEqual(['Action: First item', 'Action: Second item'])
      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('has no labelKey'))
    })

    it('should name the overflow trigger with the item label', async () => {
      fixture.componentRef.setInput('additionalActions', [
        { id: 'o', labelKey: 'L', permission: 'OVERFLOW#VIEW', callback: () => undefined, showAsOverflow: true },
      ])
      await render()

      const labels = buttons('[name="data-list-overflow-item-menu-button"]').map((b) => b.getAttribute('aria-label'))
      expect(labels).toEqual(['More actions: First item', 'More actions: Second item'])
    })

    it('should name the view button with the item label', async () => {
      TestBed.inject(UserServiceMock).permissionsTopic$.publish(['VIEW', 'EDIT', 'OVERFLOW#VIEW', 'INLINE#VIEW'])
      component.viewItem.subscribe(() => undefined)
      fixture.componentRef.setInput('viewPermission', 'VIEW')
      await render()

      const view = buttons('[id$="-viewButton"]')
      expect(view.map((b) => b.getAttribute('aria-label'))).toEqual(['View: First item', 'View: Second item'])
    })

    it('should name the delete button with the item label', async () => {
      TestBed.inject(UserServiceMock).permissionsTopic$.publish(['DELETE', 'EDIT', 'OVERFLOW#VIEW', 'INLINE#VIEW'])
      component.deleteItem.subscribe(() => undefined)
      fixture.componentRef.setInput('deletePermission', 'DELETE')
      await render()

      const remove = buttons('[id$="-deleteButton"]')
      expect(remove.map((b) => b.getAttribute('aria-label'))).toEqual(['Delete: First item', 'Delete: Second item'])
    })

    it('should name inline actions of both kinds with the item label', async () => {
      TestBed.inject(UserServiceMock).permissionsTopic$.publish(['INLINE#VIEW', 'CUSTOM#ACTION'])
      fixture.componentRef.setInput('additionalActions', [
        { id: 'callback', labelKey: 'L', permission: 'INLINE#VIEW', callback: () => undefined },
        { id: 'router', labelKey: 'L', permission: 'CUSTOM#ACTION', routerLink: '/inline' },
      ])
      await render()

      const anchors = buttons('[data-testid="data-list-action-button"]')
      expect(anchors.map((a) => a.getAttribute('aria-label'))).toEqual(['L: First item', 'L: Second item'])
      const inline = buttons('[name="data-list-action-button"]')
      expect(inline.map((b) => b.getAttribute('aria-label'))).toEqual(['L: First item', 'L: Second item'])
    })

    it('should name the grid item menu button with the item label', async () => {
      fixture.componentRef.setInput('layout', 'grid')
      await render()

      const menuButtons = buttons('[name="data-grid-item-menu-button"]')
      expect(menuButtons.map((b) => b.getAttribute('aria-label'))).toEqual([
        'More actions: First item',
        'More actions: Second item',
      ])
    })

    it('should keep the tooltips of the item actions as the bare action text', async () => {
      TestBed.inject(UserServiceMock).permissionsTopic$.publish(['EDIT', 'INLINE#VIEW', 'OVERFLOW#VIEW'])
      fixture.componentRef.setInput('additionalActions', [
        { id: 'callback', labelKey: 'L', permission: 'INLINE#VIEW', callback: () => undefined },
        { id: 'overflow', labelKey: 'L', permission: 'OVERFLOW#VIEW', callback: () => undefined, showAsOverflow: true },
      ])
      component.editItem.subscribe(() => undefined)
      fixture.componentRef.setInput('editPermission', 'EDIT')
      await render()

      const edit = buttons('[id$="-editButton"]')[0]
      expect(edit.getAttribute('aria-label')).toBe('Edit: First item')
      expect(ocxTooltipTextFor(edit)).toBe('Edit')
    })

    it('should warn when additionalActions changes and an action has no labelKey', async () => {
      fixture.detectChanges()
      warnSpy.mockClear()

      fixture.componentRef.setInput('additionalActions', [
        { id: 'labelled', labelKey: 'L', permission: 'INLINE#VIEW', callback: () => undefined },
        { id: 'unlabelled', permission: 'INLINE#VIEW', callback: () => undefined },
      ])
      fixture.detectChanges()

      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('"unlabelled"'))
      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('has no labelKey'))
    })

    it('should not render an empty overflow menu item for actions without labelKey', async () => {
      fixture.componentRef.setInput('additionalActions', [
        { id: 'o', permission: 'OVERFLOW#VIEW', callback: () => undefined, showAsOverflow: true },
      ])
      await render()
      const items = await firstValueFrom(component.overflowListMenuItems$)
      expect(items.map((i) => i.label)).toEqual(['Action'])
    })

    it('should resolve the row label through the shared helper', () => {
      // the templates resolve the label with rowLabel() via @let, one call per rendered item
      expect(component.rowLabel({ id: 'r1', name: 'First item' })).toBe('First item')
      expect(component.rowLabel({ id: 'unlabelled' })).toBe('unlabelled')
    })

    it('should name the button from a missing-translation handler that resolves asynchronously', async () => {
      // OneCX's MultiLanguageMissingTranslationHandler returns an Observable, so the
      // translation of an action key resolves only after the first render.
      const original = translateService.getParsedResult.bind(translateService)
      const spy = jest
        .spyOn(translateService, 'getParsedResult')
        .mockImplementation((key: any, params?: any) =>
          key === 'OCX_DATA_LIST_GRID.MENU.EDIT' ? of('Async edit') : (original(key, params) as any)
        )

      component.editItem.subscribe(() => undefined)
      fixture.componentRef.setInput('editPermission', 'EDIT')
      await render()

      const labels = buttons('[id$="-editButton"]').map((b) => b.getAttribute('aria-label'))
      expect(labels).toContain('Async edit: First item')
      expect(labels).toContain('Async edit: Second item')
      expect(labels.some((label) => label?.includes('OCX_DATA_LIST_GRID'))).toBe(false)

      spy.mockRestore()
    })

    it('should reflect editActionVisibleField in the visibility of the edit menu item', async () => {
      TestBed.inject(UserServiceMock).permissionsTopic$.publish(['EDIT'])
      fixture.componentRef.setInput('editPermission', 'EDIT')
      fixture.componentRef.setInput('editMenuItemKey', 'GRID_EDIT_KEY')
      fixture.componentRef.setInput('editActionVisibleField', 'ready')
      component.editItem.subscribe(() => undefined)

      component.setSelectedItem({ id: 'r1', name: 'no ready flag' } as any)
      fixture.detectChanges()
      await fixture.whenStable()

      let items = await firstValueFrom(component.gridMenuItems$)
      expect(items.find((item) => item.label === 'GRID_EDIT_KEY')?.visible).toBe(false)

      component.setSelectedItem({ id: 'r2', name: 'ready item', ready: true } as any)
      fixture.detectChanges()
      await fixture.whenStable()

      items = await firstValueFrom(component.gridMenuItems$)
      expect(items.find((item) => item.label === 'GRID_EDIT_KEY')?.visible).toBe(true)
    })

    describe('with a row configured for the action fields', () => {
      beforeEach(() => {
        fixture.componentRef.setInput('editMenuItemKey', 'GRID_EDIT_KEY')
        fixture.componentRef.setInput('editActionEnabledField', 'ready')
        fixture.componentRef.setInput('editActionVisibleField', 'ready')
        component.editItem.subscribe(() => undefined)
      })

      // Without a selection there is no row to read 'ready' from, so the menu must not treat that
      // as "not ready" and disable the action. No action is hidden when no selection exists.
      it('should not disable the menu item while no row is selected', async () => {
        fixture.detectChanges()
        await fixture.whenStable()

        const items = await firstValueFrom(component.gridMenuItems$)
        const edit = items.find((item) => item.label === 'GRID_EDIT_KEY')
        expect(edit).toBeDefined()
        expect(edit?.disabled).toBe(false)
        expect(edit?.visible).toBe(true)
      })

      it('should disable and hide the menu item for a row whose field is falsy', async () => {
        component.setSelectedItem({ id: 'r1', name: 'no ready flag' } as any)
        fixture.detectChanges()
        await fixture.whenStable()

        const items = await firstValueFrom(component.gridMenuItems$)
        const edit = items.find((item) => item.label === 'GRID_EDIT_KEY')
        expect(edit?.disabled).toBe(true)
        expect(edit?.visible).toBe(false)
      })

      it('should not leak the built-in action internals onto the menu item', async () => {
        component.viewItem.subscribe(() => undefined)
        fixture.detectChanges()
        await fixture.whenStable()

        const items = await firstValueFrom(component.gridMenuItems$)
        const view = items.find((item) => item.label === 'View')
        expect(view).toBeDefined()
        expect(Object.keys(view!)).toEqual(['label', 'icon', 'command', 'disabled', 'visible', 'automationId'])
      })

      it('should show and enable the menu item for a row with truthy field', async () => {
        component.setSelectedItem({ id: 'r2', name: 'ready item', ready: true } as any)
        fixture.detectChanges()
        await fixture.whenStable()

        const items = await firstValueFrom(component.gridMenuItems$)
        const edit = items.find((item) => item.label === 'GRID_EDIT_KEY')
        expect(edit?.disabled).toBe(false)
        expect(edit?.visible).toBe(true)
      })

      it('should show built-in action even with visible field when no visible field is configured for another action', async () => {
        fixture.componentRef.setInput('viewActionVisibleField', undefined)
        fixture.componentRef.setInput('deleteActionVisibleField', undefined)
        component.viewItem.subscribe(() => undefined)
        component.deleteItem.subscribe(() => undefined)
        fixture.detectChanges()
        await fixture.whenStable()

        const items = await firstValueFrom(component.gridMenuItems$)
        const view = items.find((item) => item.label === 'View')
        const deleteAction = items.find((item) => item.label === 'Delete')
        expect(view?.visible).toBe(true)
        expect(deleteAction?.visible).toBe(true)
      })

      describe('all three built-in actions with both enabled and visible fields', () => {
        beforeEach(() => {
          fixture.componentRef.setInput('viewMenuItemKey', 'GRID_VIEW_KEY')
          fixture.componentRef.setInput('viewActionEnabledField', 'viewable')
          fixture.componentRef.setInput('viewActionVisibleField', 'viewable')
          fixture.componentRef.setInput('deleteMenuItemKey', 'GRID_DELETE_KEY')
          fixture.componentRef.setInput('deleteActionEnabledField', 'deletable')
          fixture.componentRef.setInput('deleteActionVisibleField', 'deletable')
          component.viewItem.subscribe(() => undefined)
          component.deleteItem.subscribe(() => undefined)
        })

        it('should keep all actions visible and enabled when no row is selected', async () => {
          fixture.detectChanges()
          await fixture.whenStable()

          const items = await firstValueFrom(component.gridMenuItems$)
          const view = items.find((item) => item.label === 'GRID_VIEW_KEY')
          const edit = items.find((item) => item.label === 'GRID_EDIT_KEY')
          const deleteAction = items.find((item) => item.label === 'GRID_DELETE_KEY')
          
          expect(view?.visible).toBe(true)
          expect(view?.disabled).toBe(false)
          expect(edit?.visible).toBe(true)
          expect(edit?.disabled).toBe(false)
          expect(deleteAction?.visible).toBe(true)
          expect(deleteAction?.disabled).toBe(false)
        })

        it('should hide and disable actions when their field is falsy', async () => {
          component.setSelectedItem({
            id: 'r3',
            name: 'restricted item',
            ready: false,
            viewable: false,
            deletable: false,
          } as any)
          fixture.detectChanges()
          await fixture.whenStable()

          const items = await firstValueFrom(component.gridMenuItems$)
          const view = items.find((item) => item.label === 'GRID_VIEW_KEY')
          const edit = items.find((item) => item.label === 'GRID_EDIT_KEY')
          const deleteAction = items.find((item) => item.label === 'GRID_DELETE_KEY')
          
          expect(view?.visible).toBe(false)
          expect(view?.disabled).toBe(true)
          expect(edit?.visible).toBe(false)
          expect(edit?.disabled).toBe(true)
          expect(deleteAction?.visible).toBe(false)
          expect(deleteAction?.disabled).toBe(true)
        })

        it('should show and enable actions when their field is truthy', async () => {
          component.setSelectedItem({
            id: 'r4',
            name: 'unrestricted item',
            ready: true,
            viewable: true,
            deletable: true,
          } as any)
          fixture.detectChanges()
          await fixture.whenStable()

          const items = await firstValueFrom(component.gridMenuItems$)
          const view = items.find((item) => item.label === 'GRID_VIEW_KEY')
          const edit = items.find((item) => item.label === 'GRID_EDIT_KEY')
          const deleteAction = items.find((item) => item.label === 'GRID_DELETE_KEY')
          
          expect(view?.visible).toBe(true)
          expect(view?.disabled).toBe(false)
          expect(edit?.visible).toBe(true)
          expect(edit?.disabled).toBe(false)
          expect(deleteAction?.visible).toBe(true)
          expect(deleteAction?.disabled).toBe(false)
        })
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

        fixture.componentRef.setInput('data', [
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

        fixture.componentRef.setInput('data', [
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
      it('should render the empty message', async () => {
        fixture.componentRef.setInput('data', [])
        fixture.componentRef.setInput('emptyResultsMessage', 'No items available')
        fixture.detectChanges()

        await fixture.whenStable()

        const emptyMessage = await listGrid.getEmptyMessage()

        expect(emptyMessage).not.toBeNull()
        expect((await emptyMessage?.text())?.trim()).toBe('No items available')
      })

      it('de', async () => {
        translateService.use('de')

        fixture.componentRef.setInput('data', [])
        fixture.detectChanges()

        await fixture.whenStable()

        expect(announceSpy).toHaveBeenCalledTimes(1)
        expect(announceSpy).toHaveBeenCalledWith('Keine Ergebnisse gefunden')
      })

      it('en', async () => {
        translateService.use('en')

        fixture.componentRef.setInput('data', [])
        fixture.detectChanges()

        await fixture.whenStable()

        expect(announceSpy).toHaveBeenCalledTimes(1)
        expect(announceSpy).toHaveBeenCalledWith('No Results Found')
      })
    })

    describe('should announce "results found" when data changes', () => {
      it('de', async () => {
        translateService.use('de')

        fixture.componentRef.setInput('data', [
          ...mockData,
          {
            id: 'additionalRow',
          } as any,
        ])
        fixture.detectChanges()
        await fixture.whenStable()

        fixture.componentRef.setInput('data', mockData.slice(0, 2))
        fixture.detectChanges()
        await fixture.whenStable()

        expect(announceSpy).toHaveBeenCalledTimes(2)
        expect(announceSpy).toHaveBeenNthCalledWith(1, '6 Ergebnisse gefunden')
        expect(announceSpy).toHaveBeenNthCalledWith(2, '2 Ergebnisse gefunden')
      })

      it('en', async () => {
        translateService.use('en')

        fixture.componentRef.setInput('data', [
          ...mockData,
          {
            id: 'additionalRow',
          } as any,
        ])
        fixture.detectChanges()
        await fixture.whenStable()

        fixture.componentRef.setInput('data', mockData.slice(0, 2))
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

    beforeEach(() => {
      announceSpy = jest.spyOn(TestBed.inject(LiveAnnouncer), 'announce').mockResolvedValue()
    })

    async function render() {
      fixture.detectChanges()
      await fixture.whenStable()
    }

    it('should not announce the initial data at page load', async () => {
      const newFixture = TestBed.createComponent(DataListGridComponent)
      newFixture.componentRef.setInput('data', mockData)
      newFixture.componentRef.setInput('columns', mockColumns)
      newFixture.detectChanges()
      await newFixture.whenStable()

      expect(announceSpy).not.toHaveBeenCalled()
    })

    it('should announce the filtered item count once after a client-side filter change', async () => {
      stateService.filters.set([
        { columnId: 'name', value: 'example', filterType: FilterType.EQUALS },
        { columnId: 'name', value: 'name 1', filterType: FilterType.EQUALS },
      ])
      await render()

      expect(announceSpy).toHaveBeenCalledTimes(1)
      expect(announceSpy).toHaveBeenCalledWith('2 Results Found')
    })

    it('should announce the displayed item count once after a client-side sort change', async () => {
      stateService.sortColumn.set('name')
      stateService.sortDirection.set(DataSortDirection.DESCENDING)
      await render()

      expect(announceSpy).toHaveBeenCalledTimes(1)
      expect(announceSpy).toHaveBeenCalledWith('5 Results Found')
    })

    it('should not announce new data while a search header owns the search results', async () => {
      TestBed.inject(ResultsAnnouncementService).registerSearchHeader({
        onDestroy: () => () => undefined,
      } as unknown as DestroyRef)

      fixture.componentRef.setInput('data', mockData.slice(0, 2))
      await render()

      expect(announceSpy).not.toHaveBeenCalled()
    })

    it('should announce new data next to a search header when announceResults is true', async () => {
      TestBed.inject(ResultsAnnouncementService).registerSearchHeader({
        onDestroy: () => () => undefined,
      } as unknown as DestroyRef)
      fixture.componentRef.setInput('announceResults', true)

      fixture.componentRef.setInput('data', mockData.slice(0, 2))
      await render()

      expect(announceSpy).toHaveBeenCalledTimes(1)
      expect(announceSpy).toHaveBeenCalledWith('2 Results Found')
    })
  })

  describe('sortDirectionNumber', () => {
    it('should return 1 when sortDirection is ASCENDING', () => {
      fixture.componentRef.setInput('sortDirection', DataSortDirection.ASCENDING)
      fixture.detectChanges()

      expect(component.sortDirectionNumber).toBe(1)
    })

    it('should return -1 when sortDirection is DESCENDING', () => {
      fixture.componentRef.setInput('sortDirection', DataSortDirection.DESCENDING)
      fixture.detectChanges()

      expect(component.sortDirectionNumber).toBe(-1)
    })

    it('should return 0 when sortDirection is NONE', () => {
      fixture.componentRef.setInput('sortDirection', DataSortDirection.NONE)
      fixture.detectChanges()

      expect(component.sortDirectionNumber).toBe(0)
    })
  })

  describe('filteredColumns', () => {
    it('should return all columns when subtitleLineIds is an empty array', () => {
      fixture.componentRef.setInput('subtitleLineIds', [])
      fixture.componentRef.setInput('titleLineId', undefined)
      fixture.detectChanges()

      expect(component.filteredColumns().length).toBe(mockColumns.length)
    })
  })

  describe('row event handlers and image fallback', () => {
    it('should emit row events and handle image error', () => {
      const row = mockData[0] as any
      const deleteSpy = jest.spyOn(component.deleteItem, 'emit')
      const viewSpy = jest.spyOn(component.viewItem, 'emit')
      const editSpy = jest.spyOn(component.editItem, 'emit')

      component.onDeleteRow(row)
      component.onViewRow(row)
      component.onEditRow(row)

      expect(deleteSpy).toHaveBeenCalledWith(row)
      expect(viewSpy).toHaveBeenCalledWith(row)
      expect(editSpy).toHaveBeenCalledWith(row)

      const item = { imagePath: '/x.png' } as any
      component.imgError(item)
      expect(item.imagePath).toBe('')
    })
  })

  describe('template resolution helper branches', () => {
    it('should return undefined when template name is not found', () => {
      const templates = [{ name: 'some-template' }] as any
      expect(component.findTemplate(templates, ['missing-template'])).toBeUndefined()
    })

    it('should return direct template from getTemplate when column-specific template exists', async () => {
      const column = { id: 'name', columnType: ColumnType.STRING } as any
      const templateRef = {} as any

      ;(component as any).templatesObservables = {}
      ;(component as any).templates$ = of([{ name: 'nameIdListValue', template: templateRef }] as any)
      ;(component as any).viewTemplates$ = of([])
      ;(component as any).parentTemplates$ = of([])

      await expect(firstValueFrom(component.getTemplate(column))).resolves.toBe(templateRef)
    })
  })

  describe('grid menu command wiring', () => {
    it('should execute grid menu commands for view/edit/delete and callback actions', async () => {
      const userServiceMock = TestBed.inject(UserServiceMock)
      userServiceMock.permissionsTopic$.publish(['GRID#VIEW', 'GRID#EDIT', 'GRID#DELETE', 'CUSTOM#ACTION'])

      component.viewItem.subscribe(() => undefined)
      component.editItem.subscribe(() => undefined)
      component.deleteItem.subscribe(() => undefined)

      const callbackSpy = jest.fn()

      fixture.componentRef.setInput('viewPermission', 'GRID#VIEW')
      fixture.componentRef.setInput('viewMenuItemKey', 'GRID_VIEW_KEY')
      fixture.componentRef.setInput('editPermission', 'GRID#EDIT')
      fixture.componentRef.setInput('editMenuItemKey', 'GRID_EDIT_KEY')
      fixture.componentRef.setInput('deletePermission', 'GRID#DELETE')
      fixture.componentRef.setInput('deleteMenuItemKey', 'GRID_DELETE_KEY')
      fixture.componentRef.setInput('additionalActions', [
        {
          permission: 'CUSTOM#ACTION',
          callback: callbackSpy,
          id: 'customAction',
          labelKey: 'CUSTOM_ACTION_KEY',
        },
      ])

      const selectedItem = mockData[0] as any
      component.setSelectedItem(selectedItem)

      const viewSpy = jest.spyOn(component.viewItem, 'emit')
      const editSpy = jest.spyOn(component.editItem, 'emit')
      const deleteSpy = jest.spyOn(component.deleteItem, 'emit')

      fixture.detectChanges()
      await fixture.whenStable()

      const menuItems = await firstValueFrom(component.gridMenuItems$)
      menuItems.find((item) => item.label === 'GRID_VIEW_KEY')?.command?.({} as any)
      menuItems.find((item) => item.label === 'GRID_EDIT_KEY')?.command?.({} as any)
      menuItems.find((item) => item.label === 'GRID_DELETE_KEY')?.command?.({} as any)
      menuItems.find((item) => item.label === 'CUSTOM_ACTION_KEY')?.command?.({} as any)

      expect(viewSpy).toHaveBeenCalledWith(selectedItem)
      expect(editSpy).toHaveBeenCalledWith(selectedItem)
      expect(deleteSpy).toHaveBeenCalledWith(selectedItem)
      expect(callbackSpy).toHaveBeenCalledTimes(1)
    })
  })

  describe('permissions provider fallback', () => {
    it('should fallback to userService permissions when hasPermissionChecker is not provided', async () => {
      const userServiceMock = TestBed.inject(UserServiceMock)
      const getPermissionsSpy = jest.spyOn(userServiceMock, 'getPermissions').mockReturnValue(of(['FALLBACK#PERM']))

      ;(component as any).hasPermissionChecker = undefined

      await expect(firstValueFrom((component as any).getPermissions())).resolves.toEqual(['FALLBACK#PERM'])
      expect(getPermissionsSpy).toHaveBeenCalledTimes(1)
    })
  })

  describe('item title headings', () => {
    const headingTexts = (selector: string) =>
      Array.from(fixture.nativeElement.querySelectorAll(selector)).map((h) => (h as HTMLElement).textContent?.trim())

    it.each(['grid', 'list'])('should render item titles as level 2 headings in %s layout', async (layout) => {
      fixture.componentRef.setInput('layout', layout)
      fixture.componentRef.setInput('titleLineId', 'name')
      fixture.detectChanges()
      await fixture.whenStable()
      fixture.detectChanges()
      expect(headingTexts('h2').length).toBeGreaterThan(0)
      expect(headingTexts('h2')).toContain(mockData[0].name)
    })

    it.each(['grid', 'list'])('should use the configured level in %s layout', async (layout) => {
      fixture.componentRef.setInput('layout', layout)
      fixture.componentRef.setInput('titleLineId', 'name')
      fixture.componentRef.setInput('itemTitleHeadingLevel', 4)
      fixture.detectChanges()
      await fixture.whenStable()
      fixture.detectChanges()
      expect(headingTexts('h2')).toEqual([])
      expect(headingTexts('h4')).toContain(mockData[0].name)
    })

    it.each([1, 3, 5, 6])('should render a h%i heading for level %i', async (level) => {
      fixture.componentRef.setInput('titleLineId', 'name')
      fixture.componentRef.setInput('itemTitleHeadingLevel', level)
      fixture.detectChanges()
      await fixture.whenStable()
      fixture.detectChanges()
      expect(headingTexts(`h${level}`)).toContain(mockData[0].name)
    })

    it.each(['grid', 'list'])('should not render a heading without a title in %s layout', async (layout) => {
      fixture.componentRef.setInput('layout', layout)
      fixture.componentRef.setInput('titleLineId', 'missingProperty')
      fixture.detectChanges()
      await fixture.whenStable()
      fixture.detectChanges()
      expect(headingTexts('h1, h2, h3, h4, h5, h6')).toEqual([])
    })

    it.each(['grid', 'list'])('should not render a heading without titleLineId in %s layout', async (layout) => {
      fixture.componentRef.setInput('layout', layout)
      fixture.detectChanges()
      await fixture.whenStable()
      fixture.detectChanges()
      expect(headingTexts('h1, h2, h3, h4, h5, h6')).toEqual([])
    })
  })

  describe('accessibility semantics', () => {
    it('should render the grid title as a button that opens the view on click and Enter', async () => {
      fixture.componentRef.setInput('layout', 'grid')
      await setUpGridActionButtonMockData()

      const el: HTMLElement = fixture.nativeElement
      expect(el.querySelector('.item-name a')).toBeNull()
      const title = el.querySelector('.item-name button') as HTMLButtonElement
      expect(title).not.toBeNull()
      expect(title.getAttribute('type')).toBe('button')
      expect(title.textContent?.trim()).toBe('Card 1')

      const viewSpy = jest.fn()
      component.viewItem.subscribe(viewSpy)
      title.click()
      expect(viewSpy).toHaveBeenCalledTimes(1)
      expect(viewSpy.mock.calls[0][0].id).toBe('Test')
    })

    it('should render an empty grid title as plain text instead of an unnamed button', async () => {
      fixture.componentRef.setInput('layout', 'grid')
      await setUpGridActionButtonMockData()
      fixture.componentRef.setInput('data', [{ id: 'Test', imagePath: '', property1: '' }])
      fixture.detectChanges()
      await fixture.whenStable()

      const name = (fixture.nativeElement as HTMLElement).querySelector('.item-name') as HTMLElement
      expect(name.querySelector('button')).toBeNull()
      expect(name.querySelector('span')).not.toBeNull()
      expect(name.textContent?.trim()).toBe('')
    })

    it('should render the grid title as plain text when the view is not observed', async () => {
      fixture.componentRef.setInput('layout', 'grid')
      fixture.componentRef.setInput('data', [{ id: 'Test', imagePath: '', property1: 'Card 1' }])
      fixture.componentRef.setInput('titleLineId', 'property1')
      fixture.detectChanges()
      await fixture.whenStable()

      const name = (fixture.nativeElement as HTMLElement).querySelector('.item-name') as HTMLElement
      expect(name.querySelector('a, button')).toBeNull()
      expect(name.textContent?.trim()).toBe('Card 1')
    })

    it('should expose grid cards as list items of a list', async () => {
      fixture.componentRef.setInput('layout', 'grid')
      await setUpGridActionButtonMockData()

      const list = (fixture.nativeElement as HTMLElement).querySelector('[role="list"]') as HTMLElement
      expect(list).not.toBeNull()
      expect(list.querySelectorAll(':scope > [role="listitem"]').length).toBe(1)
    })

    it('should render list values as definition list name/value pairs', async () => {
      fixture.componentRef.setInput('layout', 'list')
      await setUpListActionButtonMockData()
      const deferBlocks = await fixture.getDeferBlocks()
      for (const block of deferBlocks) {
        await block.render(DeferBlockState.Complete)
      }

      const el: HTMLElement = fixture.nativeElement
      const dl = el.querySelector('[role="listitem"] dl') as HTMLElement
      expect(dl).not.toBeNull()
      const dts = dl.querySelectorAll('dt')
      const dds = dl.querySelectorAll('dd')
      expect(dts.length).toBeGreaterThan(0)
      expect(dts.length).toBe(dds.length)
      const groups = Array.from(dl.querySelectorAll(':scope > *'))
      expect(groups.map((group) => [group.tagName, ...Array.from(group.children).map((c) => c.tagName)])).toEqual(
        groups.map(() => ['DIV', 'DT', 'DD'])
      )
      expect(el.querySelector('[role="list"] > :not([role="listitem"]):not([aria-hidden="true"])')).toBeNull()
    })
  })
})
