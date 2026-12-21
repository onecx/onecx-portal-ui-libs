import { ComponentFixture, TestBed } from '@angular/core/testing'
import { ActivatedRoute, RouterModule } from '@angular/router'
import { DataViewModule } from '@openng/optimus-ui/dataview'
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http'
import { provideHttpClientTesting } from '@angular/common/http/testing'
import { TranslateService } from '@ngx-translate/core'
import { provideTranslateTestingService } from '@onecx/angular-testing'
import {
  provideAppStateServiceMock,
  provideUserServiceMock,
  UserServiceMock,
} from '@onecx/angular-integration-interface/mocks'
import { TooltipStyle } from '@openng/optimus-ui/tooltip'
import { AngularAcceleratorModule } from '../../angular-accelerator.module'
import { ColumnType } from '../../model/column-type.model'
import { DataListGridComponent } from '../data-list-grid/data-list-grid.component'
import { DataTableComponent } from '../data-table/data-table.component'
import { DataViewComponent } from './data-view.component'
import { DataViewStateService } from '../../services/data-view-state.service'

globalThis.MutationObserver = jest.fn(function MutationObserver() {
  this.observe = jest.fn()
  this.disconnect = jest.fn()
  return this
})

const row = (id: string, name: string, description: string) => ({
  id,
  name,
  description,
  version: 0,
  creationDate: '2023-09-12T09:34:11.997048Z',
  modificationDate: '2023-09-12T09:34:11.997048Z',
  status: 'some status',
  endDate: '2023-09-14T09:34:09Z',
  startDate: '2023-09-13T09:34:05Z',
})

const mockData = [
  row('195ee34e-41c6-47b7-8fc4-3f245dee7651', 'some name', ''),
  row('5f8bb05b-d089-485e-a234-0bb6ff25234e', 'example', 'example description'),
  row('cf9e7d6b-5362-46af-91f8-62f7ef5c6064', 'name 1', ''),
  row('cf9e7d6b-5362-46af-91f8-62f7ef5c6065', 'name 2', ''),
  row('cf9e7d6b-5362-46af-91f8-62f7ef5c6066', 'name 3', ''),
]

const column = (id: string) => ({
  columnType: ColumnType.STRING,
  id,
  nameKey: `COLUMN_HEADER_NAME.${id.toUpperCase()}`,
  filterable: true,
  sortable: true,
  predefinedGroupKeys: ['PREDEFINED_GROUP.DEFAULT', 'PREDEFINED_GROUP.EXTENDED', 'PREDEFINED_GROUP.FULL'],
})
const mockColumns = [column('name'), column('description')]

async function createFixture(): Promise<ComponentFixture<DataViewComponent>> {
  await TestBed.configureTestingModule({
    declarations: [DataViewComponent, DataListGridComponent, DataTableComponent],
    imports: [DataViewModule, AngularAcceleratorModule, RouterModule],
    providers: [
      provideTranslateTestingService({ en: {} }),
      provideUserServiceMock(),
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => '1' } } } },
      provideHttpClient(withInterceptorsFromDi()),
      provideHttpClientTesting(),
      provideAppStateServiceMock(),
      TooltipStyle,
      DataViewStateService,
    ],
  }).compileComponents()

  const fixture = TestBed.createComponent(DataViewComponent)
  fixture.componentRef.setInput('data', mockData)
  fixture.componentRef.setInput('columns', mockColumns)
  TestBed.inject(UserServiceMock).permissionsTopic$.publish(['VIEW', 'EDIT', 'DELETE'])
  fixture.detectChanges()
  return fixture
}

describe('DataViewComponent row label', () => {
  let fixture: ComponentFixture<DataViewComponent>

  beforeEach(async () => {
    fixture = await createFixture()
  })

  it('should forward rowLabelField to the rendered table and name row actions with it', async () => {
    TestBed.inject(TranslateService).setTranslation(
      'en',
      { OCX_DATA_TABLE: { ROW_ACTION_ARIA_LABEL: '{{action}}: {{row}}', ACTIONS: { EDIT: 'Edit' } } },
      true
    )
    fixture.componentInstance.editItem.subscribe(() => undefined)
    fixture.componentRef.setInput('layout', 'table')
    fixture.componentRef.setInput('editPermission', 'EDIT')
    fixture.componentRef.setInput('rowLabelField', 'description')
    fixture.detectChanges()
    await fixture.whenStable()

    const editLabels = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('.editTableRowButton')).map(
      (b) => b.getAttribute('aria-label')
    )
    expect(editLabels).toEqual([
      'Edit: some name',
      'Edit: example description',
      'Edit: name 1',
      'Edit: name 2',
      'Edit: name 3',
    ])
  })
})
